// ZLauncherElevate - eksekutor operasi privileged.
//
// Dipanggil launcher lewat ShellExecuteW verb "runas" sehingga UAC muncul
// hanya saat aksi privileged benar-benar dibutuhkan. Kontrak:
//
//   ZLauncherElevate.exe <request.json> <response.json>
//
// Request : { op: "apply"|"restore"|"power"|"probe", entries: [...], scheme }
// Response: { ok, data: { originals, restored, scheme, previous }, messages, error }
//
// Tanpa NuGet: registry lewat P/Invoke advapi32, power plan lewat powercfg.

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace ZLauncherElevate;

internal static class Native
{
    public const int HKEY_CLASSES_ROOT = unchecked((int)0x80000000);
    public const int HKEY_CURRENT_USER = unchecked((int)0x80000001);
    public const int HKEY_LOCAL_MACHINE = unchecked((int)0x80000002);
    public const int HKEY_USERS = unchecked((int)0x80000003);

    public const int KEY_READ = 0x20019;
    public const int KEY_WRITE = 0x20006;
    public const int KEY_ALL_ACCESS = 0xF003F;

    public const int REG_SZ = 1;
    public const int REG_EXPAND_SZ = 2;
    public const int REG_DWORD = 4;

    public const int ERROR_SUCCESS = 0;
    public const int ERROR_FILE_NOT_FOUND = 2;

    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern int RegOpenKeyExW(IntPtr hKey, string subKey, int options,
        int samDesired, out IntPtr result);

    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern int RegCreateKeyExW(IntPtr hKey, string subKey, int reserved,
        string? className, int options, int samDesired, IntPtr security,
        out IntPtr result, out int disposition);

    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern int RegQueryValueExW(IntPtr hKey, string valueName,
        IntPtr reserved, out int type, byte[]? data, ref int dataSize);

    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern int RegSetValueExW(IntPtr hKey, string valueName,
        int reserved, int type, byte[] data, int dataSize);

    [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    public static extern int RegDeleteValueW(IntPtr hKey, string valueName);

    [DllImport("advapi32.dll", SetLastError = true)]
    public static extern int RegCloseKey(IntPtr hKey);
}

internal sealed class EntryDto
{
    public string? hive { get; set; }
    public string? path { get; set; }
    public string? name { get; set; }
    public string? type { get; set; }
    public string? value { get; set; }
    public string? kind { get; set; }
    public string? original { get; set; }
}

internal sealed class RequestDto
{
    public string? op { get; set; }
    public string? scheme { get; set; }
    public string? gameId { get; set; }
    public string? tweakId { get; set; }
    public List<EntryDto>? entries { get; set; }
}

internal sealed class OriginalDto
{
    public string hive { get; set; } = "HKCU";
    public string path { get; set; } = "";
    public string name { get; set; } = "";
    public string type { get; set; } = "u32";
    public string? original { get; set; }
}

internal sealed class DataDto
{
    public List<OriginalDto>? originals { get; set; }
    public int? restored { get; set; }
    public string? scheme { get; set; }
    public string? previous { get; set; }
    public string? os { get; set; }
    public bool? admin { get; set; }
}

internal sealed class ResponseDto
{
    public bool ok { get; set; }
    public DataDto? data { get; set; }
    public List<string> messages { get; set; } = new();
    public string? error { get; set; }
}

[JsonSourceGenerationOptions(DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull)]
[JsonSerializable(typeof(RequestDto))]
[JsonSerializable(typeof(ResponseDto))]
internal partial class HelperJson : JsonSerializerContext
{
}

internal static class Program
{
    private static int Main(string[] args)
    {
        if (args.Length < 2)
        {
            return 2;
        }

        string requestPath = args[0];
        string responsePath = args[1];

        var response = new ResponseDto();
        try
        {
            string raw = File.ReadAllText(requestPath);
            RequestDto? request = JsonSerializer.Deserialize(raw, HelperJson.Default.RequestDto);
            if (request is null)
            {
                throw new InvalidOperationException("permintaan kosong");
            }

            switch ((request.op ?? "probe").ToLowerInvariant())
            {
                case "apply":
                    response.data = Apply(request, response.messages);
                    break;
                case "restore":
                    response.data = Restore(request, response.messages);
                    break;
                case "power":
                    response.data = SetPower(request, response.messages);
                    break;
                default:
                    response.data = new DataDto
                    {
                        admin = true,
                        os = Environment.OSVersion.VersionString,
                    };
                    break;
            }

            response.ok = true;
        }
        catch (Exception ex)
        {
            response.ok = false;
            response.error = ex.Message;
        }

        try
        {
            WriteResponse(responsePath, response);
        }
        catch
        {
            return 1;
        }

        try
        {
            File.Delete(requestPath);
        }
        catch
        {
            // biarkan launcher yang membersihkan
        }

        return response.ok ? 0 : 1;
    }

    private static void WriteResponse(string path, ResponseDto response)
    {
        string json = JsonSerializer.Serialize(response, HelperJson.Default.ResponseDto);
        string tmp = path + ".tmp";
        File.WriteAllText(tmp, json, new UTF8Encoding(false));
        File.Move(tmp, path, true);
    }

    private static IntPtr Hive(string? name)
    {
        return (name ?? "HKCU").ToUpperInvariant() switch
        {
            "HKLM" or "HKEY_LOCAL_MACHINE" => (IntPtr)Native.HKEY_LOCAL_MACHINE,
            "HKCR" or "HKEY_CLASSES_ROOT" => (IntPtr)Native.HKEY_CLASSES_ROOT,
            "HKU" or "HKEY_USERS" => (IntPtr)Native.HKEY_USERS,
            _ => (IntPtr)Native.HKEY_CURRENT_USER,
        };
    }

    private static DataDto Apply(RequestDto request, List<string> messages)
    {
        var originals = new List<OriginalDto>();
        foreach (EntryDto entry in request.entries ?? new List<EntryDto>())
        {
            string hive = entry.hive ?? "HKCU";
            string path = entry.path ?? "";
            string name = entry.name ?? "";
            string type = (entry.type ?? "u32").ToLowerInvariant();
            string value = entry.value ?? "";

            if (path.Length == 0 || name.Length == 0)
            {
                messages.Add("entri tidak lengkap dilewati");
                continue;
            }

            int rc = Native.RegCreateKeyExW(Hive(hive), path, 0, null, 0,
                Native.KEY_READ | Native.KEY_WRITE, IntPtr.Zero, out IntPtr key,
                out _);
            if (rc != Native.ERROR_SUCCESS)
            {
                messages.Add($"buka {hive}\\{path} gagal (kode {rc})");
                continue;
            }

            try
            {
                (bool exists, int oldType, string? oldValue) = ReadValue(key, name);
                if (exists && oldType != Native.REG_DWORD && oldType != Native.REG_SZ)
                {
                    messages.Add($"{path}\\{name} tipe {oldType} tidak didukung, dilewati");
                    continue;
                }

                byte[] bytes = type == "string"
                    ? Encoding.Unicode.GetBytes(value + "\0")
                    : BitConverter.GetBytes(uint.Parse(value));
                int setType = type == "string" ? Native.REG_SZ : Native.REG_DWORD;

                rc = Native.RegSetValueExW(key, name, 0, setType, bytes, bytes.Length);
                if (rc != Native.ERROR_SUCCESS)
                {
                    messages.Add($"tulis {path}\\{name} gagal (kode {rc})");
                    continue;
                }

                originals.Add(new OriginalDto
                {
                    hive = hive,
                    path = path,
                    name = name,
                    type = type,
                    original = exists ? oldValue : null,
                });
            }
            finally
            {
                Native.RegCloseKey(key);
            }
        }

        return new DataDto { originals = originals };
    }

    private static DataDto Restore(RequestDto request, List<string> messages)
    {
        int restored = 0;
        foreach (EntryDto entry in request.entries ?? new List<EntryDto>())
        {
            string kind = (entry.kind ?? "registry").ToLowerInvariant();
            if (kind == "power")
            {
                if (!string.IsNullOrEmpty(entry.original) && SetScheme(entry.original!))
                {
                    restored++;
                }
                continue;
            }

            string hive = entry.hive ?? "HKCU";
            string path = entry.path ?? "";
            string name = entry.name ?? "";
            string type = (entry.type ?? "u32").ToLowerInvariant();

            int rc = Native.RegOpenKeyExW(Hive(hive), path, 0,
                Native.KEY_READ | Native.KEY_WRITE, out IntPtr key);
            if (rc != Native.ERROR_SUCCESS)
            {
                // Kunci sudah tidak ada: tidak ada yang perlu dikembalikan.
                restored++;
                continue;
            }

            try
            {
                if (entry.original is null)
                {
                    Native.RegDeleteValueW(key, name);
                    restored++;
                    continue;
                }

                byte[] bytes = type == "string"
                    ? Encoding.Unicode.GetBytes(entry.original + "\0")
                    : BitConverter.GetBytes(uint.Parse(entry.original));
                int setType = type == "string" ? Native.REG_SZ : Native.REG_DWORD;
                rc = Native.RegSetValueExW(key, name, 0, setType, bytes, bytes.Length);
                if (rc == Native.ERROR_SUCCESS)
                {
                    restored++;
                }
                else
                {
                    messages.Add($"kembalikan {path}\\{name} gagal (kode {rc})");
                }
            }
            finally
            {
                Native.RegCloseKey(key);
            }
        }

        return new DataDto { restored = restored };
    }

    private static DataDto SetPower(RequestDto request, List<string> messages)
    {
        string scheme = request.scheme ?? "e9a42b02-d5df-448d-aa00-03f14749eb61";
        string? previous = ActiveScheme();
        if (!SetScheme(scheme))
        {
            throw new InvalidOperationException($"powercfg menolak skema {scheme}");
        }

        if (previous is null)
        {
            messages.Add("skema daya sebelumnya tidak terbaca");
        }

        return new DataDto { scheme = scheme, previous = previous };
    }

    private static (bool exists, int type, string? value) ReadValue(IntPtr key, string name)
    {
        int type = 0;
        int size = 0;
        int rc = Native.RegQueryValueExW(key, name, IntPtr.Zero, out type, null, ref size);
        if (rc != Native.ERROR_SUCCESS || size <= 0)
        {
            return (false, 0, null);
        }

        byte[] buffer = new byte[size];
        rc = Native.RegQueryValueExW(key, name, IntPtr.Zero, out type, buffer, ref size);
        if (rc != Native.ERROR_SUCCESS)
        {
            return (false, 0, null);
        }

        if (type == Native.REG_DWORD && size >= 4)
        {
            return (true, type, BitConverter.ToUInt32(buffer, 0).ToString());
        }

        if (type == Native.REG_SZ || type == Native.REG_EXPAND_SZ)
        {
            string text = Encoding.Unicode.GetString(buffer, 0, size).TrimEnd('\0');
            return (true, type, text);
        }

        return (true, type, null);
    }

    private static string? ActiveScheme()
    {
        string? output = RunPowerCfg("/getactivescheme");
        if (output is null)
        {
            return null;
        }

        int idx = output.IndexOf("GUID:", StringComparison.OrdinalIgnoreCase);
        if (idx < 0)
        {
            return null;
        }

        string tail = output.Substring(idx + 5).Trim();
        int space = tail.IndexOf(' ');
        if (space > 0)
        {
            tail = tail.Substring(0, space);
        }

        return tail.Length >= 36 ? tail.Substring(0, 36) : null;
    }

    private static bool SetScheme(string guid)
    {
        return RunPowerCfg($"/setactive {guid}") is not null;
    }

    private static string? RunPowerCfg(string arguments)
    {
        var info = new ProcessStartInfo("powercfg.exe", arguments)
        {
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true,
        };

        using Process? process = Process.Start(info);
        if (process is null)
        {
            return null;
        }

        string output = process.StandardOutput.ReadToEnd();
        process.StandardError.ReadToEnd();
        process.WaitForExit(15000);
        return process.HasExited && process.ExitCode == 0 ? output : null;
    }
}
