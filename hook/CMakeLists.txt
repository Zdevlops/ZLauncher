cmake_minimum_required(VERSION 3.20)
project(ZLauncherHook LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_library(ZLauncherHook SHARED src/hook.cpp)

target_compile_definitions(ZLauncherHook PRIVATE
  WIN32_LEAN_AND_MEAN
  NOMINMAX
  UNICODE
  _UNICODE
)

target_link_libraries(ZLauncherHook PRIVATE d3d11 dxgi user32)

set_target_properties(ZLauncherHook PROPERTIES
  OUTPUT_NAME "ZLauncherHook"
  PREFIX ""
)

if(MSVC)
  target_compile_options(ZLauncherHook PRIVATE /O2 /EHsc /MT /Gy /GS-)
  target_link_options(ZLauncherHook PRIVATE /INCREMENTAL:NO /OPT:REF /OPT:ICF)
endif()
