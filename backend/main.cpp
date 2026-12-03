#include "api.h"

#include <cerrno>
#include <cstdlib>
#include <exception>
#include <iostream>
#include <limits>
#include <stdexcept>

namespace {

unsigned short readPort() {
    const char* configuredPort = std::getenv("PORT");
    if (configuredPort == nullptr || *configuredPort == '\0') {
        return 18080;
    }

    char* end = nullptr;
    errno = 0;
    const long port = std::strtol(configuredPort, &end, 10);
    if (errno != 0 || end == configuredPort || *end != '\0' ||
        port < 1 || port > std::numeric_limits<unsigned short>::max()) {
        throw std::invalid_argument("PORT must be an integer between 1 and 65535.");
    }
    return static_cast<unsigned short>(port);
}

}  // namespace

int main() {
    try {
        automata::ApiApp app;
        automata::configureApi(app);
        const unsigned short port = readPort();
        std::cout << "Automata Studio API listening on http://localhost:"
                  << port << std::endl;
        app.port(port).multithreaded().run();
    } catch (const std::exception& error) {
        std::cerr << "Failed to start API: " << error.what() << std::endl;
        return 1;
    }
    return 0;
}
