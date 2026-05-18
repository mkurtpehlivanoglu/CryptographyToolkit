add_library(haval INTERFACE)
target_include_directories(haval INTERFACE .)

# Qt entegrasyonu derlenecekse:
find_package(Qt5 COMPONENTS Core REQUIRED)
add_library(haval_qt INTERFACE)
target_link_libraries(haval_qt INTERFACE haval Qt5::Core)