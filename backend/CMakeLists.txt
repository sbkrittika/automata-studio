cmake_minimum_required(VERSION 3.16)
project(AutomataStudioBackend LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

include(FetchContent)

set(CROW_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
set(CROW_BUILD_TESTS OFF CACHE BOOL "" FORCE)
set(CROW_INSTALL OFF CACHE BOOL "" FORCE)

FetchContent_Declare(
    asio_source
    GIT_REPOSITORY https://github.com/chriskohlhoff/asio.git
    GIT_TAG asio-1-30-2
    GIT_SHALLOW TRUE
)
FetchContent_GetProperties(asio_source)
if(NOT asio_source_POPULATED)
    FetchContent_Populate(asio_source)
endif()
set(ASIO_INCLUDE_DIR "${asio_source_SOURCE_DIR}/asio/include"
    CACHE PATH "Standalone Asio include directory" FORCE)

FetchContent_Declare(
    crow
    GIT_REPOSITORY https://github.com/CrowCpp/Crow.git
    GIT_TAG v1.2.1
    GIT_SHALLOW TRUE
)
FetchContent_MakeAvailable(crow)

FetchContent_Declare(
    nlohmann_json
    GIT_REPOSITORY https://github.com/nlohmann/json.git
    GIT_TAG v3.11.3
    GIT_SHALLOW TRUE
)
set(JSON_BuildTests OFF CACHE INTERNAL "")
FetchContent_MakeAvailable(nlohmann_json)

add_library(automata automata.cpp)
target_include_directories(automata PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})

add_executable(automata_tests tests/automata_tests.cpp)
target_link_libraries(automata_tests PRIVATE automata)

add_executable(automata_api main.cpp)
target_sources(automata_api PRIVATE api.cpp)
target_link_libraries(automata_api PRIVATE automata Crow::Crow nlohmann_json::nlohmann_json)

enable_testing()
add_test(NAME automata_tests COMMAND automata_tests)
