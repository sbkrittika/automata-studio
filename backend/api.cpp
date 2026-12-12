#include "api.h"

#include "automata.h"

#include <nlohmann/json.hpp>

#include <algorithm>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace automata {
namespace {

using Json = nlohmann::json;

constexpr std::size_t kMaxNfaStates = 10;
constexpr std::size_t kMaxAlphabetSymbols = 16;
constexpr std::size_t kMaxTransitions = 2048;
constexpr std::size_t kMaxRequestBytes = 1024 * 1024;

Json errorJson(const std::string& message) {
    return Json{{"error", message}};
}

crow::response jsonResponse(int status, const Json& body) {
    crow::response response(status, body.dump());
    response.set_header("Content-Type", "application/json");
    return response;
}

const Json& requiredField(const Json& object,
                          const std::string& key,
                          const std::string& parent) {
    if (!object.is_object() || !object.contains(key)) {
        throw std::invalid_argument("Missing required field: " + parent + "." + key);
    }
    return object.at(key);
}

std::string requiredString(const Json& value, const std::string& field) {
    if (!value.is_string()) {
        throw std::invalid_argument(field + " must be a string.");
    }
    const std::string result = value.get<std::string>();
    if (result.empty()) {
        throw std::invalid_argument(field + " cannot be empty.");
    }
    return result;
}

std::vector<std::string> readStringArray(const Json& value,
                                         const std::string& field) {
    if (!value.is_array()) {
        throw std::invalid_argument(field + " must be an array of strings.");
    }

    std::vector<std::string> result;
    result.reserve(value.size());
    for (std::size_t index = 0; index < value.size(); ++index) {
        result.push_back(requiredString(value[index],
                                       field + "[" + std::to_string(index) + "]"));
    }
    return result;
}

NFA parseNfa(const Json& input) {
    if (!input.is_object()) {
        throw std::invalid_argument("Request body must be a JSON object.");
    }

    NFA nfa;
    nfa.states = readStringArray(requiredField(input, "states", "request"),
                                 "states");
    nfa.alphabet = readStringArray(requiredField(input, "alphabet", "request"),
                                   "alphabet");
    nfa.initialState =
        requiredString(requiredField(input, "initialState", "request"),
                       "initialState");
    const auto finalStates =
        readStringArray(requiredField(input, "finalStates", "request"),
                        "finalStates");
    nfa.finalStates.insert(finalStates.begin(), finalStates.end());

    if (nfa.states.size() > kMaxNfaStates) {
        throw std::invalid_argument("The API supports at most 14 NFA states.");
    }
    if (nfa.alphabet.size() > kMaxAlphabetSymbols) {
        throw std::invalid_argument("The API supports at most 16 alphabet symbols.");
    }
    if (std::find(nfa.alphabet.begin(), nfa.alphabet.end(), "ε") !=
            nfa.alphabet.end() ||
        std::find(nfa.alphabet.begin(), nfa.alphabet.end(), "epsilon") !=
            nfa.alphabet.end()) {
        throw std::invalid_argument(
            "Epsilon is a transition type, not an alphabet symbol.");
    }

    const Json& transitions =
        requiredField(input, "transitions", "request");
    if (!transitions.is_array()) {
        throw std::invalid_argument("transitions must be an array.");
    }
    if (transitions.size() > kMaxTransitions) {
        throw std::invalid_argument("The API supports at most 2048 transitions.");
    }

    for (std::size_t index = 0; index < transitions.size(); ++index) {
        const Json& transition = transitions[index];
        const std::string prefix = "transitions[" + std::to_string(index) + "]";
        const std::string from =
            requiredString(requiredField(transition, "from", prefix),
                           prefix + ".from");
        const std::string to =
            requiredString(requiredField(transition, "to", prefix),
                           prefix + ".to");
        const Json& symbol = requiredField(transition, "symbol", prefix);

        if (symbol.is_null()) {
            nfa.addTransition(from, std::nullopt, to);
        } else {
            const std::string symbolValue =
                requiredString(symbol, prefix + ".symbol");
            if (symbolValue == "ε" || symbolValue == "epsilon") {
                nfa.addTransition(from, std::nullopt, to);
            } else {
                nfa.addTransition(from, symbolValue, to);
            }
        }
    }

    nfa.validate();
    return nfa;
}

Json stateSetJson(const StateSet& states) {
    return Json(std::vector<std::string>(states.begin(), states.end()));
}

std::string formatStateSet(const StateSet& states) {
    if (states.empty()) {
        return "∅";
    }

    std::string result = "{";
    for (const State& state : states) {
        if (result.size() > 1) {
            result += ", ";
        }
        result += state;
    }
    return result + "}";
}

Json nfaTable(const NFA& nfa) {
    Json rows = Json::array();
    for (const State& state : nfa.states) {
        for (const Symbol& symbol : nfa.alphabet) {
            const auto destinations = nfa.transitions.find({state, symbol});
            rows.push_back({
                {"state", state},
                {"symbol", symbol},
                {"destinations",
                 destinations == nfa.transitions.end()
                     ? Json::array()
                     : stateSetJson(destinations->second)}
            });
        }
        const auto epsilonDestinations = nfa.epsilonTransitions.find(state);
        rows.push_back({
            {"state", state},
            {"symbol", "ε"},
            {"destinations",
             epsilonDestinations == nfa.epsilonTransitions.end()
                 ? Json::array()
                 : stateSetJson(epsilonDestinations->second)}
        });
    }
    return rows;
}

Json nfaGraph(const NFA& nfa) {
    Json nodes = Json::array();
    for (const State& state : nfa.states) {
        nodes.push_back({
            {"id", state},
            {"label", state},
            {"initial", state == nfa.initialState},
            {"isFinal", nfa.finalStates.count(state) != 0}
        });
    }

    std::map<std::pair<State, State>, std::set<Symbol>> grouped;
    for (const auto& transition : nfa.transitions) {
        for (const State& destination : transition.second) {
            grouped[{transition.first.first, destination}].insert(
                transition.first.second);
        }
    }
    for (const auto& transition : nfa.epsilonTransitions) {
        for (const State& destination : transition.second) {
            grouped[{transition.first, destination}].insert("ε");
        }
    }

    Json edges = Json::array();
    std::size_t index = 0;
    for (const auto& entry : grouped) {
        std::string label;
        for (const Symbol& symbol : entry.second) {
            if (!label.empty()) {
                label += ", ";
            }
            label += symbol;
        }
        edges.push_back({
            {"id", "nfa-" + std::to_string(index++)},
            {"source", entry.first.first},
            {"target", entry.first.second},
            {"label", label}
        });
    }
    return {{"nodes", nodes}, {"edges", edges}};
}

Json dfaTable(const DFA& dfa) {
    std::map<std::pair<std::string, Symbol>, std::string> destinations;
    for (const DFATransition& transition : dfa.transitions) {
        destinations[{transition.from, transition.symbol}] = transition.to;
    }

    Json rows = Json::array();
    for (const DFAState& state : dfa.states) {
        Json row = {
            {"state", state.id},
            {"nfaStates", stateSetJson(state.nfaStates)},
            {"isFinal", state.isFinal},
            {"transitions", Json::object()}
        };
        for (const Symbol& symbol : dfa.alphabet) {
            row["transitions"][symbol] =
                destinations.at({state.id, symbol});
        }
        rows.push_back(std::move(row));
    }
    return rows;
}

Json dfaGraph(const DFA& dfa) {
    Json nodes = Json::array();
    for (const DFAState& state : dfa.states) {
        nodes.push_back({
            {"id", state.id},
            {"label", state.id},
            {"subset", stateSetJson(state.nfaStates)},
            {"initial", state.id == dfa.initialState},
            {"isFinal", state.isFinal}
        });
    }

    std::map<std::pair<std::string, std::string>, std::set<Symbol>> grouped;
    for (const DFATransition& transition : dfa.transitions) {
        grouped[{transition.from, transition.to}].insert(transition.symbol);
    }

    Json edges = Json::array();
    std::size_t index = 0;
    for (const auto& entry : grouped) {
        std::string label;
        for (const Symbol& symbol : entry.second) {
            if (!label.empty()) {
                label += ", ";
            }
            label += symbol;
        }
        edges.push_back({
            {"id", "dfa-" + std::to_string(index++)},
            {"source", entry.first.first},
            {"target", entry.first.second},
            {"label", label}
        });
    }
    return {{"nodes", nodes}, {"edges", edges}};
}

Json conversionExplanation(const std::vector<ConversionStep>& trace) {
    Json steps = Json::array();
    for (const ConversionStep& step : trace) {
        if (step.type == "initial-closure") {
            steps.push_back({
                {"type", step.type},
                {"title", "Find the initial epsilon closure"},
                {"currentState", step.currentState},
                {"nfaInitialState", step.initialNfaState},
                {"epsilonClosure", stateSetJson(step.epsilonClosure)},
                {"detail", "ε-closure({" + step.initialNfaState + "}) = " +
                               formatStateSet(step.epsilonClosure) + ", so this is " +
                               step.currentState + "."}
            });
        } else if (step.type == "transition") {
            steps.push_back({
                {"type", step.type},
                {"title", "Process " + step.currentState + " on " + step.symbol},
                {"currentState", step.currentState},
                {"currentSubset", stateSetJson(step.currentSubset)},
                {"symbol", step.symbol},
                {"moveResult", stateSetJson(step.moveResult)},
                {"epsilonClosure", stateSetJson(step.epsilonClosure)},
                {"destinationState", step.destinationState},
                {"newlyGenerated", step.newlyGenerated},
                {"detail", "move(" + formatStateSet(step.currentSubset) + ", " +
                               step.symbol + ") = " + formatStateSet(step.moveResult) +
                               "; ε-closure(move) = " +
                               formatStateSet(step.epsilonClosure) + ", giving " +
                               step.destinationState +
                               (step.newlyGenerated ? " (new DFA state)." : ".")}
            });
        } else if (step.type == "final-states") {
            std::string finalStateNames;
            for (const std::string& state : step.finalStates) {
                if (!finalStateNames.empty()) finalStateNames += ", ";
                finalStateNames += state;
            }
            steps.push_back({
                {"type", step.type},
                {"title", "Mark accepting DFA states"},
                {"states", step.finalStates},
                {"detail", "A DFA state is accepting exactly when its subset "
                           "contains at least one NFA accepting state. Accepting "
                           "DFA states: " +
                               (finalStateNames.empty()
                                    ? std::string("none.")
                                    : finalStateNames + ".")}
            });
        }
    }
    return steps;
}

Json convert(const NFA& nfa) {
    std::vector<ConversionStep> steps;
    const DFA dfa = subsetConstruction(nfa, &steps);
    std::vector<std::string> finalStates;
    for (const DFAState& state : dfa.states) {
        if (state.isFinal) {
            finalStates.push_back(state.id);
        }
    }

    return {
        {"nfa",
         {{"states", nfa.states},
          {"alphabet", nfa.alphabet},
          {"initialState", nfa.initialState},
          {"finalStates", nfa.finalStates},
          {"transitionTable", nfaTable(nfa)},
          {"graph", nfaGraph(nfa)}}},
        {"dfa",
         {{"states", dfaTable(dfa)},
          {"alphabet", dfa.alphabet},
          {"initialState", dfa.initialState},
          {"finalStates", finalStates},
          {"graph", dfaGraph(dfa)}}},
        {"explanation", conversionExplanation(steps)}
    };
}

}  // namespace

void configureApi(ApiApp& app) {
    app.get_middleware<crow::CORSHandler>()
        .global()
        .origin("*")
        .methods(crow::HTTPMethod::Get, crow::HTTPMethod::Post,
                 crow::HTTPMethod::Options)
        .headers("Content-Type");

    CROW_ROUTE(app, "/api/health")
        .methods(crow::HTTPMethod::Get)([] {
            return jsonResponse(200, Json{{"status", "ok"}});
        });

    CROW_ROUTE(app, "/api/convert")
        .methods(crow::HTTPMethod::Post, crow::HTTPMethod::Options)(
            [](const crow::request& request) {
                if (request.method == crow::HTTPMethod::Options) {
                    return jsonResponse(200, Json{{"status", "ok"}});
                }

                if (request.body.size() > kMaxRequestBytes) {
                    return jsonResponse(413, errorJson(
                        "Request body must not exceed 1 MiB."));
                }

                Json input;
                try {
                    input = Json::parse(request.body);
                } catch (const Json::parse_error& error) {
                    return jsonResponse(400, errorJson(
                        std::string("Invalid JSON: ") + error.what()));
                }

                try {
                    return jsonResponse(200, convert(parseNfa(input)));
                } catch (const std::invalid_argument& error) {
                    return jsonResponse(400, errorJson(error.what()));
                } catch (const std::out_of_range& error) {
                    return jsonResponse(400, errorJson(error.what()));
                }
        });
}

}  // namespace automata
