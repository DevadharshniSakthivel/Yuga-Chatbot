/**
 * YUGA Knowledge Base
 * -----------------------------------------------------------------------
 * Chunked, topic-tagged knowledge extracted from the YUGA project spec
 * (renewable energy + battery marketplace, IoT + AI powered).
 *
 * Each entry has:
 *  - id:       stable identifier
 *  - topic:    short human label
 *  - keywords: terms used for lightweight retrieval matching
 *  - content:  the actual grounding text injected into the system prompt
 *
 * retrieve(query) does simple keyword scoring over this array and returns
 * the top N chunks. This keeps the bot's answers grounded in the actual
 * spec instead of the model inventing platform behavior.
 */

const KB = [
  {
    id: "overview",
    topic: "What YUGA is",
    keywords: ["what is yuga", "overview", "about", "platform", "marketplace", "purpose"],
    content: `YUGA is a digital marketplace connecting renewable energy producers and energy buyers
through one unified platform. Producers monitor their generation with IoT-enabled devices
(ESP32-based monitors, sensors, smart meters, battery/BMS interfaces), identify surplus energy,
and list it for trading. Buyers discover listings, compare them, and initiate transactions.
AI/ML analyzes energy, consumption, marketplace, and battery data to power forecasting,
recommendations, anomaly detection, and buyer-producer matching.`
  },
  {
    id: "distance-p2p",
    topic: "Buying energy from far away / physical delivery limits",
    keywords: ["far away", "distance", "location", "how far", "long distance", "grid", "delivery", "transfer energy", "physically"],
    content: `Energy on YUGA is real, physical electricity, not a digital token that can be shipped
anywhere - so a purchase is only physically deliverable if the buyer and producer are connected
to the same electrical grid or a compatible local distribution network. Because of this, YUGA's
marketplace listings always include the producer's location, and the AI-powered
producer-buyer matching considers location alongside energy requirement, availability, price,
and preferences - so buyers naturally see and are matched with producers who can actually
deliver to them. "Buying from far away" in the sense of browsing/comparing listings anywhere is
fully supported (search and filter work platform-wide), but completing a real energy transaction
requires grid compatibility. Cross-region participation is called out explicitly as a roadmap
item under Future Enhancements: "smart-grid integration with renewable energy infrastructure
and grid-level energy management" and "expansion to larger communities and commercial energy
markets" - meaning wider-distance trading is a planned evolution, not a current guarantee.
Battery trading is a partial exception: because batteries are physical goods that can be shipped,
the future Battery Marketplace is described as connecting "verified battery owners and potential
buyers" more broadly, evaluated on capacity, health, compatibility and lifecycle rather than
strict grid proximity.`
  },
  {
    id: "p2p-flow",
    topic: "How a peer-to-peer transaction works",
    keywords: ["p2p", "peer to peer", "transaction", "how to buy", "how to sell", "trade", "order", "purchase energy", "sell energy"],
    content: `Producer flow: Producer -> selects available (surplus) energy -> creates an energy
listing -> sets quantity & price -> listing goes through verification -> listing appears on the
Marketplace.
Buyer flow: Buyer -> browses energy listings -> searches/filters -> views energy details
(quantity, source, price, availability, producer info, generation info, location, status) ->
selects a listing -> purchases energy -> transaction is recorded.
Underlying transaction workflow: buyer selects energy -> order is created -> availability is
verified -> transaction is processed -> the energy trade is recorded -> order is marked
completed. All transactions are kept in a transaction history for transparency and tracking, and
the platform maintains audit logs of activity. This is peer-to-peer in the sense that it directly
connects an individual producer's surplus to an individual buyer's demand through the
marketplace, with YUGA managing listings, matching, verification, and transaction records rather
than a third-party utility being the seller.`
  },
  {
    id: "iot-integration",
    topic: "IoT integration - how devices connect",
    keywords: ["iot", "esp32", "sensor", "mqtt", "device", "smart meter", "integration", "hardware", "connect device"],
    content: `Typical IoT data path: Sensors / Smart Meter -> ESP32 -> Wi-Fi -> MQTT -> YUGA IoT
Service. The ESP32 (or an IoT gateway) reads voltage, current, and power from connected sensors,
computes energy generated/consumed, and publishes readings with a timestamp and device status
over MQTT. The YUGA IoT Service validates incoming data (checking for duplicates and abnormal
readings) before storing it, which is what lets the marketplace show real generation/surplus
numbers instead of manually entered ones.
Battery IoT path is similar but goes through the Battery Management System (BMS) first:
Battery -> BMS -> ESP32/Gateway -> MQTT -> YUGA IoT Service -> stored as battery telemetry
(voltage, current, temperature, SOC, SOH, charge/discharge status, cycle count).
To connect a new device: it must be registered in the platform (IoT device registration is part
of the IoT Monitoring Module), after which its telemetry is authenticated and validated on
ingest as part of YUGA's security layer (see IoT Security).`
  },
  {
    id: "surplus-detection",
    topic: "How surplus energy is calculated",
    keywords: ["surplus", "available energy", "how much can i sell", "excess energy"],
    content: `Surplus is simply Energy Generated minus Energy Consumed, computed from live IoT
readings (example given in the spec: 50 kWh generated - 30 kWh consumed = 20 kWh available
surplus). Once surplus is identified, the producer chooses whether to store it in a battery or
trade it on the Energy Marketplace - it's the producer's decision, not automatic.`
  },
  {
    id: "battery-info",
    topic: "Battery monitoring & battery marketplace",
    keywords: ["battery", "bms", "soc", "soh", "battery health", "battery marketplace"],
    content: `For supported batteries, YUGA reads telemetry through a BMS/IoT interface: voltage,
current, temperature, State of Charge (SOC), State of Health (SOH), charging/discharging status,
and cycle count. This is surfaced to buyers so they can judge a listed battery's condition before
buying - e.g. "Battery Health: 92%, Capacity: 10 kWh, SOC: 78%, Cycles: 450." A dedicated,
broader Battery Marketplace (connecting battery owners and buyers more generally, evaluated on
capacity/price/health/compatibility/lifecycle) is listed under Future Enhancements rather than
being fully built out today.`
  },
  {
    id: "ai-features",
    topic: "AI / ML features",
    keywords: ["ai", "ml", "prediction", "recommendation", "forecast", "matching", "anomaly", "price recommendation"],
    content: `YUGA's AI layer takes IoT + marketplace data through cleaning -> feature creation ->
an ML model -> a prediction -> a recommendation or alert shown on the dashboard. Concretely it
provides: energy generation prediction, energy demand prediction, price recommendations (based
on historical market data, availability and demand), best-time-to-buy/sell suggestions,
producer-buyer matching (using energy requirement, availability, price, and location), anomaly
detection on IoT/battery readings, and battery recommendations (by capacity, price, health,
usage needs, and location). Importantly, AI in YUGA never executes a trade itself - it only
recommends; the user always makes the final decision (Collect -> Process -> Predict ->
Recommend -> User Decides).`
  },
  {
    id: "security",
    topic: "Security & data validation",
    keywords: ["security", "secure", "auth", "authentication", "encryption", "privacy", "safe", "trust"],
    content: `Security flow: Authenticate -> Authorize -> Validate -> Encrypt/Protect -> Monitor ->
Audit. Concretely YUGA uses: user authentication with role-based access control (different
permissions for producers, buyers, battery users, and admins), IoT device authentication plus
validation of incoming telemetry, secured API endpoints with input validation, protection of
sensitive user/energy/battery/transaction data, traceable and secure transaction records,
anomaly detection for suspicious energy/IoT activity, and audit logging of important system
events.`
  },
  {
    id: "roles",
    topic: "User roles",
    keywords: ["roles", "who can use", "producer", "buyer", "admin", "user type"],
    content: `Four roles: Energy Producer (generates renewable energy, monitors generation, lists
surplus for trading), Energy Buyer (searches, compares, and purchases available renewable
energy), Administrator (manages users, listings, transactions, IoT devices and overall platform
activity), and IoT Device (an automated role - it collects and sends energy/battery data to
YUGA, it doesn't log in like a person).`
  },
  {
    id: "modules",
    topic: "Functional modules",
    keywords: ["modules", "features", "what can it do", "functional"],
    content: `YUGA's functional modules: User & Authentication, Energy Management (asset
registration, generation/consumption monitoring, surplus calculation, history), IoT Monitoring
(device registration, telemetry collection, MQTT, validation), Energy Marketplace (listings,
browse/search/filter/compare), AI & Recommendation, Transaction (purchase, order processing,
status, history), Analytics & Dashboard (producer/buyer/battery dashboards), Notification
(listing/transaction/energy/battery alerts, AI recommendations), and Admin (user/listing/device
management, transaction monitoring, reports). Flow: User & Auth -> Energy Management <-> IoT
Monitoring -> Energy Marketplace -> Transactions -> Analytics & AI -> Notifications.`
  },
  {
    id: "dashboards",
    topic: "Dashboards",
    keywords: ["dashboard", "analytics", "stats", "reports"],
    content: `Producer Dashboard: current generation, consumption, surplus, listings, sales,
revenue, historical generation, battery status. Buyer Dashboard: energy purchased, active
orders, energy usage, recommended listings. Admin Dashboard: users, producers, buyers, energy
listings, battery listings, transactions, IoT devices, data validation, system activity.`
  },
  {
    id: "tech-stack",
    topic: "Technology stack",
    keywords: ["tech stack", "technology", "built with", "stack", "database used", "framework"],
    content: `Frontend: React.js. Backend: Firebase Services. Database: PostgreSQL/MongoDB. IoT
controller: ESP32 with voltage & current sensors; batteries add BMS + battery sensors. IoT
communication: MQTT. API: REST. Auth: JWT. Charts/analytics: Chart.js / Recharts. Deployment:
cloud-based. Core data path: React -> Firebase Services -> PostgreSQL. IoT path:
ESP32 -> MQTT -> Backend/Firebase Service. AI path: AI/ML -> Backend -> YUGA Platform.`
  },
  {
    id: "database",
    topic: "Database entities",
    keywords: ["database", "entities", "schema", "data model"],
    content: `Main entities: Users (accounts/roles/profiles), Energy Assets (renewable source
details), IoT Devices (registered ESP32/meters), Energy Readings (voltage/current/power/
generation/consumption), Energy Listings, Orders, Transactions, AI Predictions, Notifications,
Audit Logs. Relationship shape: a User owns Energy Assets, which have IoT Devices, which
produce Energy Readings; a User can also own Batteries with Battery Telemetry; Energy/Battery
Listings lead to Orders, which lead to Transactions, all of which feed AI/Analytics.`
  },
  {
    id: "future",
    topic: "Roadmap / future enhancements",
    keywords: ["future", "roadmap", "coming soon", "not yet", "planned", "blockchain", "smart grid", "mobile app"],
    content: `Planned but not yet built: dynamic real-time market pricing, deeper BMS/battery
health integration and storage optimization, more advanced AI forecasting, blockchain
integration for tamper-resistant transactions, smart-grid integration (this is what would enable
broader long-distance trading), a dedicated mobile app, support for more renewable sources
(wind, hydro, etc.), integrated digital payments, AI-based automated energy optimization, a
standalone battery marketplace, and expansion to larger/commercial energy markets.`
  }
];

/**
 * Very lightweight keyword-overlap retrieval. Good enough for a spec-grounded
 * FAQ/support bot; swap for embeddings if the KB grows much larger.
 */
function retrieve(query, topN = 4) {
  const q = query.toLowerCase();
  const scored = KB.map((chunk) => {
    let score = 0;
    for (const kw of chunk.keywords) {
      if (q.includes(kw)) score += 2;
    }
    // light bonus for topic word overlap
    for (const word of chunk.topic.toLowerCase().split(/\W+/)) {
      if (word.length > 3 && q.includes(word)) score += 1;
    }
    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const anyMatch = scored.some((s) => s.score > 0);
  const picked = anyMatch
    ? scored.filter((s) => s.score > 0).slice(0, topN)
    : scored.slice(0, topN); // fallback: send the most generic chunks

  return picked.map((s) => s.chunk);
}

module.exports = { KB, retrieve };
