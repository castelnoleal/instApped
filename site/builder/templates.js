/* instApped builder templates. © 2026 instApped. All rights reserved.
 * Every template works with no AI and no network: sample content, pages,
 * navigation, colours, fonts and icons are all here, and every block runs
 * offline inside the built app.
 */
(function (root) {
  "use strict";
  var CATEGORIES = [
    { id: "business", label: "Business", icon: "shop" },
    { id: "productivity", label: "Productivity", icon: "tasks" },
    { id: "education", label: "Education", icon: "school" },
    { id: "community", label: "Community", icon: "users" },
    { id: "finance", label: "Finance", icon: "wallet" },
    { id: "health", label: "Health and lifestyle", icon: "activity" },
    { id: "events", label: "Events", icon: "ticket" },
    { id: "media", label: "Media", icon: "play" },
    { id: "games", label: "Games", icon: "game" }
  ];
  function b(type, props) { return { type: type, props: props }; }
  function pg(id, title, icon, blocks) { return { id: id, title: title, icon: icon, blocks: blocks }; }
  var go = function (page) { return { type: "page", value: page }; };
  var none = { type: "", value: "" };

  var TEMPLATES = [
    {
      id: "cafe", name: "Café and shop", category: "business", icon: "coffee",
      description: "A menu with prices, your story, opening hours and an order form that customers can send you by email.",
      features: ["Menu with prices", "Order form", "Contact, map and hours", "Bottom tabs"],
      keywords: "restaurant food menu bakery coffee shop store order",
      theme: { primary: "#7A4B2A", onPrimary: "#FFFFFF", background: "#FBF6F0", surface: "#FFFFFF", text: "#2B1D14", muted: "#7D6A5D", accent: "#E0A458", font: "rounded", headingFont: "serif", radius: 16 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Harbor Café", "home", [
          b("hero", { title: "Fresh every morning", subtitle: "Coffee, pastries and lunch made in our kitchen.", align: "left", buttonLabel: "See the menu", action: go("menu"), image: "" }),
          b("stats", { items: [{ value: "7am", label: "Opens" }, { value: "4.8", label: "Rating" }, { value: "12", label: "Daily bakes" }] }),
          b("heading", { text: "Today's picks", size: "m" }),
          b("cards", { columns: 2, items: [{ title: "Cinnamon roll", text: "Warm, with glaze", icon: "star", image: "", action: go("menu") }, { title: "Iced latte", text: "Our house blend", icon: "coffee", image: "", action: go("menu") }] })
        ]),
        pg("menu", "Menu", "list", [
          b("heading", { text: "Coffee", size: "s" }),
          b("list", { items: [{ title: "Espresso", subtitle: "Double shot", meta: "₱110", icon: "coffee", image: "", action: none }, { title: "Flat white", subtitle: "Velvety milk", meta: "₱160", icon: "coffee", image: "", action: none }, { title: "Iced latte", subtitle: "House blend over ice", meta: "₱170", icon: "coffee", image: "", action: none }] }),
          b("heading", { text: "Bakery", size: "s" }),
          b("list", { items: [{ title: "Cinnamon roll", subtitle: "Baked at 6am", meta: "₱120", icon: "star", image: "", action: none }, { title: "Ham and cheese croissant", subtitle: "Flaky and buttery", meta: "₱150", icon: "star", image: "", action: none }] })
        ]),
        pg("order", "Order", "bag", [
          b("text", { text: "Order ahead and we'll have it ready. **Pickup only** for now.", card: true }),
          b("form", { title: "Your order", fields: [{ label: "Name", type: "text", required: true }, { label: "Phone", type: "tel", required: true }, { label: "Items", type: "textarea", required: true }, { label: "Pickup time", type: "select", options: "As soon as possible, In 30 minutes, In 1 hour", required: true }], submitLabel: "Send order", sendTo: "", successText: "Thanks! Your order is on its way to us." })
        ]),
        pg("visit", "Visit", "pin", [
          b("contact", { phone: "+63 912 345 6789", email: "", whatsapp: "", address: "12 Harbor Street, Cebu City", hours: "Mon–Sat 7:00–19:00" }),
          b("faq", { items: [{ q: "Do you have Wi-Fi?", a: "Yes, ask the counter for the password." }, { q: "Can I reserve a table?", a: "Call us and we'll keep one for you." }] })
        ])
      ]
    },
    {
      id: "services", name: "Service business", category: "business", icon: "briefcase",
      description: "Show your services and prices, let customers book a visit, and answer common questions.",
      features: ["Services with prices", "Booking form", "Reviews and questions", "Call and WhatsApp buttons"],
      keywords: "salon repair cleaning plumber consultant booking appointment agency",
      theme: { primary: "#1F5F8B", onPrimary: "#FFFFFF", background: "#F3F7FA", surface: "#FFFFFF", text: "#13212E", muted: "#5B6B7A", accent: "#3BB3A0", font: "system", headingFont: "system", radius: 12 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "BrightFix", "home", [
          b("hero", { title: "Repairs done right, the same day", subtitle: "Licensed technicians in your area.", align: "left", buttonLabel: "Book a visit", action: go("book"), image: "" }),
          b("cards", { columns: 2, items: [{ title: "Aircon", text: "Cleaning and repair", icon: "settings", image: "", action: go("services") }, { title: "Plumbing", text: "Leaks and fittings", icon: "settings", image: "", action: go("services") }, { title: "Electrical", text: "Wiring and outlets", icon: "settings", image: "", action: go("services") }, { title: "Appliances", text: "Fridges and washers", icon: "settings", image: "", action: go("services") }] }),
          b("button", { label: "Call us now", style: "secondary", action: { type: "call", value: "+63 912 000 1111" } })
        ]),
        pg("services", "Services", "list", [
          b("list", { items: [{ title: "Aircon cleaning", subtitle: "Split or window type", meta: "from ₱900", icon: "check", image: "", action: go("book") }, { title: "Leak repair", subtitle: "Sinks, pipes and toilets", meta: "from ₱700", icon: "check", image: "", action: go("book") }, { title: "Outlet install", subtitle: "Per outlet", meta: "₱450", icon: "check", image: "", action: go("book") }] }),
          b("text", { text: "Prices include the visit. Parts are quoted before we start.", card: false })
        ]),
        pg("book", "Book", "calendar", [
          b("form", { title: "Book a visit", fields: [{ label: "Name", type: "text", required: true }, { label: "Phone", type: "tel", required: true }, { label: "Service", type: "select", options: "Aircon, Plumbing, Electrical, Appliances", required: true }, { label: "Preferred date", type: "date", required: true }, { label: "Address and notes", type: "textarea", required: false }], submitLabel: "Request booking", sendTo: "", successText: "Thanks! We'll text you to confirm the time." })
        ]),
        pg("about", "About", "info", [
          b("stats", { items: [{ value: "8 yrs", label: "In business" }, { value: "2,000+", label: "Jobs done" }, { value: "4.9", label: "Rating" }] }),
          b("faq", { items: [{ q: "Do you give a warranty?", a: "Yes, 30 days on all labour." }, { q: "Which areas do you cover?", a: "All of Metro Cebu." }] }),
          b("contact", { phone: "+63 912 000 1111", email: "hello@example.com", whatsapp: "+63 912 000 1111", address: "", hours: "Every day 8:00–18:00" })
        ])
      ]
    },
    {
      id: "planner", name: "Daily planner", category: "productivity", icon: "tasks",
      description: "A to-do list, a focus timer and quick notes, all saved on the phone so they work offline.",
      features: ["To-do list that saves", "Focus timer", "Notes", "Works offline"],
      keywords: "todo tasks planner notes pomodoro focus timer organizer",
      theme: { primary: "#4B48C6", onPrimary: "#FFFFFF", background: "#F5F5FB", surface: "#FFFFFF", text: "#1C1B33", muted: "#66657F", accent: "#F28B50", font: "system", headingFont: "system", radius: 14 },
      nav: { type: "tabs" },
      pages: [
        pg("today", "Today", "tasks", [
          b("todo", { title: "Today", items: ["Plan the week", "Answer messages", "30 minutes of deep work"], allowAdd: true }),
          b("todo", { title: "Later", items: ["Book dentist", "Buy groceries"], allowAdd: true })
        ]),
        pg("focus", "Focus", "timer", [
          b("timer", { title: "Focus session", minutes: 25 }),
          b("timer", { title: "Short break", minutes: 5 }),
          b("text", { text: "Work for 25 minutes, then rest for 5. After four rounds, take a longer break.", card: true })
        ]),
        pg("notes", "Notes", "book", [b("notes", { title: "Notes", placeholder: "Write a quick note…" })])
      ]
    },
    {
      id: "course", name: "Study course", category: "education", icon: "school",
      description: "Lessons, a quiz that keeps the best score, and a notes page for students.",
      features: ["Lesson list", "Quiz with scoring", "Study notes", "Drawer menu"],
      keywords: "school lessons course study quiz learning class tutor training",
      theme: { primary: "#0E7C66", onPrimary: "#FFFFFF", background: "#F2F8F6", surface: "#FFFFFF", text: "#11261F", muted: "#55706A", accent: "#F4C542", font: "system", headingFont: "serif", radius: 12 },
      nav: { type: "drawer" },
      pages: [
        pg("home", "Science 101", "home", [
          b("hero", { title: "Learn the basics, one lesson at a time", subtitle: "Short lessons and a quiz to check what you know.", align: "left", buttonLabel: "Start lesson 1", action: go("lesson1"), image: "" }),
          b("list", { items: [{ title: "Lesson 1: The solar system", subtitle: "5 minutes", meta: "", icon: "globe", image: "", action: go("lesson1") }, { title: "Lesson 2: States of matter", subtitle: "6 minutes", meta: "", icon: "book", image: "", action: go("lesson2") }, { title: "Quiz", subtitle: "Test yourself", meta: "", icon: "trophy", image: "", action: go("quiz") }] })
        ]),
        pg("lesson1", "The solar system", "globe", [
          b("text", { text: "The solar system has **eight planets** that orbit the Sun.\n\nThe four inner planets are rocky. The four outer planets are giants made mostly of gas and ice.", card: true }),
          b("image", { src: "", caption: "Add a diagram here" }),
          b("button", { label: "Next lesson", style: "primary", action: go("lesson2") })
        ]),
        pg("lesson2", "States of matter", "book", [
          b("text", { text: "Matter is usually a **solid**, a **liquid** or a **gas**.\n\nHeating can change one state into another, like ice melting into water.", card: true }),
          b("button", { label: "Take the quiz", style: "primary", action: go("quiz") })
        ]),
        pg("quiz", "Quiz", "trophy", [b("quiz", { title: "Check what you learned", questions: [{ q: "How many planets are in the solar system?", options: "Seven, Eight, Nine", answer: 2 }, { q: "Which planet is the largest?", options: "Saturn, Earth, Jupiter", answer: 3 }, { q: "What does ice become when it melts?", options: "Gas, Water, Steam", answer: 2 }] })]),
        pg("notes", "My notes", "edit", [b("notes", { title: "Study notes", placeholder: "Write what you want to remember…" })])
      ]
    },
    {
      id: "club", name: "Club or group", category: "community", icon: "users",
      description: "News for members, upcoming meetups, useful links and a sign-up form for new members.",
      features: ["News list", "Meetup schedule", "Links", "Join form"],
      keywords: "club group church organization members neighborhood team association",
      theme: { primary: "#B23A48", onPrimary: "#FFFFFF", background: "#FBF5F6", surface: "#FFFFFF", text: "#2A1418", muted: "#7A5C61", accent: "#F2C14E", font: "rounded", headingFont: "rounded", radius: 18 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Riverside Runners", "home", [
          b("hero", { title: "Run together every Saturday", subtitle: "All paces welcome. Coffee after.", align: "center", buttonLabel: "Join the club", action: go("join"), image: "" }),
          b("heading", { text: "Latest news", size: "m" }),
          b("list", { items: [{ title: "New route this month", subtitle: "We're trying the riverside loop.", meta: "", icon: "bell", image: "", action: none }, { title: "Club shirts are here", subtitle: "Pick yours up on Saturday.", meta: "", icon: "gift", image: "", action: none }] })
        ]),
        pg("meetups", "Meetups", "calendar", [
          b("countdown", { title: "Next run starts in", date: "", doneText: "We're running now. See you there!" }),
          b("schedule", { items: [{ time: "Sat 6:00", title: "Easy 5K", detail: "Meet at the park gate" }, { time: "Wed 18:30", title: "Track session", detail: "City oval" }, { time: "Sun 7:00", title: "Long run", detail: "Riverside path" }] })
        ]),
        pg("links", "Links", "link", [b("links", { items: [{ label: "Group chat", icon: "chat", action: { type: "url", value: "https://example.com/chat" } }, { label: "Facebook page", icon: "globe", action: { type: "url", value: "https://example.com" } }, { label: "Email the organisers", icon: "mail", action: { type: "email", value: "hello@example.com" } }] })]),
        pg("join", "Join", "user", [b("form", { title: "Become a member", fields: [{ label: "Name", type: "text", required: true }, { label: "Email", type: "email", required: true }, { label: "Usual pace", type: "select", options: "Walking, Easy, Moderate, Fast", required: false }], submitLabel: "Join", sendTo: "", successText: "Welcome! We'll send you the details." })])
      ]
    },
    {
      id: "budget", name: "Budget tracker", category: "finance", icon: "wallet",
      description: "Track spending by category with a monthly total, plus savings tips. Data stays on the phone.",
      features: ["Expense tracker", "Monthly total", "Categories", "Savings tips"],
      keywords: "money budget expense spending savings finance wallet tracker",
      theme: { primary: "#16794A", onPrimary: "#FFFFFF", background: "#F2F7F4", surface: "#FFFFFF", text: "#0F241A", muted: "#56705F", accent: "#FFB020", font: "system", headingFont: "system", radius: 14 },
      nav: { type: "tabs" },
      pages: [
        pg("spend", "Spending", "wallet", [b("expenses", { title: "This month", currency: "₱", categories: "Food, Transport, Bills, Shopping, Fun, Other" })]),
        pg("goals", "Goals", "trophy", [
          b("stats", { items: [{ value: "₱5,000", label: "Monthly goal" }, { value: "20%", label: "Save rate" }] }),
          b("todo", { title: "Money goals", items: ["Build a 3-month emergency fund", "Pay off the credit card", "Save for a trip"], allowAdd: true })
        ]),
        pg("tips", "Tips", "info", [b("faq", { items: [{ q: "The 50/30/20 rule", a: "Spend 50% on needs, 30% on wants and save 20%." }, { q: "Track small spending", a: "Coffee and snacks add up. Log them for one month." }, { q: "Pay yourself first", a: "Move savings out on payday, before you spend." }] })])
      ]
    },
    {
      id: "wellness", name: "Habits and wellness", category: "health", icon: "activity",
      description: "Track daily habits across the week, time a workout or meditation, and keep a journal.",
      features: ["Weekly habit tracker", "Workout timer", "Journal", "Works offline"],
      keywords: "health fitness habit wellness meditation workout journal water sleep",
      theme: { primary: "#2E7D9A", onPrimary: "#FFFFFF", background: "#F1F7F9", surface: "#FFFFFF", text: "#10242C", muted: "#57717B", accent: "#F28C8C", font: "rounded", headingFont: "rounded", radius: 20 },
      nav: { type: "tabs" },
      pages: [
        pg("habits", "Habits", "fire", [b("habits", { title: "This week", habits: ["Drink 8 glasses of water", "Walk 30 minutes", "Sleep by 11pm", "Stretch"] })]),
        pg("move", "Move", "activity", [b("timer", { title: "Workout", minutes: 20 }), b("timer", { title: "Meditate", minutes: 10 }), b("list", { items: [{ title: "Morning stretch", subtitle: "5 minutes, no equipment", meta: "", icon: "leaf", image: "", action: none }, { title: "Bodyweight circuit", subtitle: "Squats, push-ups, planks", meta: "", icon: "activity", image: "", action: none }] })]),
        pg("journal", "Journal", "book", [b("notes", { title: "How do you feel today?", placeholder: "Write a few lines…" })])
      ]
    },
    {
      id: "event", name: "Event guide", category: "events", icon: "ticket",
      description: "A countdown, the full schedule, venue directions, questions and an RSVP form.",
      features: ["Countdown", "Schedule", "Venue map link", "RSVP form"],
      keywords: "event wedding conference concert festival party meetup schedule rsvp",
      theme: { primary: "#6A3FB5", onPrimary: "#FFFFFF", background: "#F7F4FC", surface: "#FFFFFF", text: "#1E1530", muted: "#6B6080", accent: "#FF7A59", font: "system", headingFont: "condensed", radius: 16 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Tech Summit 2027", "home", [
          b("hero", { title: "Tech Summit 2027", subtitle: "One day of talks, workshops and friends.", align: "center", buttonLabel: "RSVP now", action: go("rsvp"), image: "" }),
          b("countdown", { title: "Doors open in", date: "", doneText: "The summit is on!" }),
          b("stats", { items: [{ value: "20", label: "Talks" }, { value: "6", label: "Workshops" }, { value: "800", label: "Guests" }] })
        ]),
        pg("schedule", "Schedule", "calendar", [b("schedule", { items: [{ time: "08:30", title: "Registration", detail: "Lobby" }, { time: "09:30", title: "Opening keynote", detail: "Main hall" }, { time: "11:00", title: "Workshops", detail: "Rooms A–F" }, { time: "13:00", title: "Lunch", detail: "Garden" }, { time: "17:00", title: "Closing and raffle", detail: "Main hall" }] })]),
        pg("venue", "Venue", "pin", [b("contact", { phone: "", email: "info@example.com", whatsapp: "", address: "Convention Center, Cebu City", hours: "08:00–18:00" }), b("faq", { items: [{ q: "Is there parking?", a: "Yes, in the basement. Arrive early." }, { q: "Can I bring a guest?", a: "Add their name in the RSVP form." }] })]),
        pg("rsvp", "RSVP", "check", [b("form", { title: "Will you come?", fields: [{ label: "Name", type: "text", required: true }, { label: "Email", type: "email", required: true }, { label: "Attending", type: "select", options: "Yes, Maybe, No", required: true }, { label: "Guests", type: "number", required: false }], submitLabel: "Send RSVP", sendTo: "", successText: "Thanks! Your RSVP is saved." })])
      ]
    },
    {
      id: "portfolio", name: "Portfolio and media", category: "media", icon: "camera",
      description: "Show your work in a gallery, add a video or podcast episode, and link to your profiles.",
      features: ["Photo gallery", "Video or audio player", "Links", "Contact"],
      keywords: "portfolio photographer artist music podcast video creator gallery band",
      theme: { primary: "#111111", onPrimary: "#FFFFFF", background: "#F4F4F4", surface: "#FFFFFF", text: "#111111", muted: "#666666", accent: "#E5484D", font: "system", headingFont: "condensed", radius: 6 },
      nav: { type: "tabs" },
      pages: [
        pg("work", "Studio Lumen", "image", [
          b("hero", { title: "Photography and film", subtitle: "Weddings, brands and stories.", align: "left", buttonLabel: "Get in touch", action: go("contact"), image: "" }),
          b("gallery", { images: [{ src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }] })
        ]),
        pg("watch", "Watch", "play", [b("media", { kind: "video", src: "", title: "Latest film" }), b("media", { kind: "audio", src: "", title: "Podcast episode" })]),
        pg("contact", "Contact", "mail", [b("links", { items: [{ label: "Instagram", icon: "camera", action: { type: "url", value: "https://example.com" } }, { label: "YouTube", icon: "play", action: { type: "url", value: "https://example.com" } }] }), b("contact", { phone: "", email: "hello@example.com", whatsapp: "", address: "", hours: "" })])
      ]
    },
    {
      id: "minigames", name: "Mini games", category: "games", icon: "game",
      description: "A memory card game and a trivia quiz, with best scores saved on the phone.",
      features: ["Memory game", "Trivia quiz", "Best scores", "Works offline"],
      keywords: "game games memory trivia quiz puzzle kids fun play",
      theme: { primary: "#E4572E", onPrimary: "#FFFFFF", background: "#FFF6EF", surface: "#FFFFFF", text: "#2B1A12", muted: "#7A6155", accent: "#29B6F6", font: "rounded", headingFont: "rounded", radius: 22 },
      nav: { type: "tabs" },
      pages: [
        pg("memory", "Memory", "grid", [b("memory", { title: "Find the pairs", icons: "star, heart, music, leaf, gift, trophy" })]),
        pg("trivia", "Trivia", "trophy", [b("quiz", { title: "Trivia time", questions: [{ q: "What colour do you get by mixing blue and yellow?", options: "Green, Purple, Orange", answer: 1 }, { q: "How many legs does a spider have?", options: "Six, Eight, Ten", answer: 2 }, { q: "Which is the fastest land animal?", options: "Lion, Cheetah, Horse", answer: 2 }] })]),
        pg("about", "How to play", "info", [b("text", { text: "**Memory:** tap two cards to flip them. Match all the pairs in as few moves as you can.\n\n**Trivia:** pick an answer for each question. Your best score is saved.", card: true })])
      ]
    }
  ];
  var api = { CATEGORIES: CATEGORIES, TEMPLATES: TEMPLATES };
  root.IABuilderTemplates = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
