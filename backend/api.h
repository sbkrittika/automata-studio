#ifndef AUTOMATA_STUDIO_API_H
#define AUTOMATA_STUDIO_API_H

#include "crow.h"
#include "crow/middlewares/cors.h"

namespace automata {

using ApiApp = crow::App<crow::CORSHandler>;

void configureApi(ApiApp& app);

}  // namespace automata

#endif
