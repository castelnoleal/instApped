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
    { id: "games", label: "Games", icon: "game" },
    { id: "personal", label: "Personal", icon: "user" },
    { id: "pro", label: "Pro bonus", icon: "star", pro: true }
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
    },
    {
      id: "store", name: "Online store", category: "business", icon: "bag",
      description: "Show your products with pictures and prices, take orders by form, and answer delivery questions.",
      features: ["Product pictures and prices", "Order form", "Delivery and payment questions", "Chat buttons"],
      keywords: "store shop products online selling merch clothes order delivery cart",
      theme: { primary: "#1F2937", onPrimary: "#FFFFFF", background: "#F7F7F5", surface: "#FFFFFF", text: "#111827", muted: "#6B7280", accent: "#E0A52E", font: "system", headingFont: "system", radius: 14 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Northwind Goods", "home", [
          b("hero", { title: "Made to last", subtitle: "Small-batch goods, packed by hand and shipped nationwide.", align: "left", buttonLabel: "Shop now", action: go("shop"), image: "" }),
          b("heading", { text: "Best sellers", size: "m" }),
          b("cards", { columns: 2, items: [{ title: "Canvas tote", text: "₱690", icon: "bag", image: "", action: go("shop") }, { title: "Desk lamp", text: "₱1,450", icon: "star", image: "", action: go("shop") }, { title: "Ceramic mug", text: "₱420", icon: "coffee", image: "", action: go("shop") }, { title: "Gift box", text: "₱990", icon: "gift", image: "", action: go("shop") }] })
        ]),
        pg("shop", "Shop", "bag", [
          b("list", { items: [{ title: "Canvas tote", subtitle: "Natural or black", meta: "₱690", icon: "bag", image: "", action: go("order") }, { title: "Desk lamp", subtitle: "Warm LED, oak base", meta: "₱1,450", icon: "star", image: "", action: go("order") }, { title: "Ceramic mug", subtitle: "350 ml, dishwasher safe", meta: "₱420", icon: "coffee", image: "", action: go("order") }, { title: "Gift box", subtitle: "Mug, candle and card", meta: "₱990", icon: "gift", image: "", action: go("order") }] })
        ]),
        pg("order", "Order", "cart", [
          b("form", { title: "Place an order", fields: [{ label: "Name", type: "text", required: true }, { label: "Phone", type: "tel", required: true }, { label: "Delivery address", type: "textarea", required: true }, { label: "What would you like?", type: "textarea", required: true }, { label: "Payment", type: "select", options: "Cash on delivery, GCash, Bank transfer", required: true }], submitLabel: "Send order", sendTo: "", successText: "Thanks! We'll message you to confirm your order." })
        ]),
        pg("help", "Help", "info", [
          b("faq", { items: [{ q: "How long is delivery?", a: "2 to 5 days within the country." }, { q: "Can I return an item?", a: "Yes, within 7 days if it's unused." }, { q: "How do I pay?", a: "Cash on delivery, GCash or bank transfer." }] }),
          b("contact", { phone: "+63 917 000 0000", email: "hello@example.com", whatsapp: "+63 917 000 0000", address: "", hours: "Mon–Fri 9:00–18:00" })
        ])
      ]
    },
    {
      id: "notes", name: "Notes and checklists", category: "productivity", icon: "tasks",
      description: "Checklists, quick notes and a focus timer in one simple app that works without internet.",
      features: ["Checklists you can add to", "Quick notes", "Focus timer", "Saved on the phone"],
      keywords: "notes checklist todo list memo shopping list focus pomodoro",
      theme: { primary: "#0F766E", onPrimary: "#FFFFFF", background: "#F0FDFA", surface: "#FFFFFF", text: "#0B2B28", muted: "#55716D", accent: "#F59E0B", font: "rounded", headingFont: "rounded", radius: 18 },
      nav: { type: "tabs" },
      pages: [
        pg("lists", "Lists", "tasks", [b("todo", { title: "Today", items: ["Buy groceries", "Call the bank", "Water the plants"], allowAdd: true }), b("todo", { title: "Shopping", items: ["Eggs", "Rice", "Coffee"], allowAdd: true })]),
        pg("notes", "Notes", "file", [b("notes", { title: "Notes", placeholder: "Write a note…" })]),
        pg("focus", "Focus", "timer", [b("timer", { title: "Focus", minutes: 25 }), b("timer", { title: "Short break", minutes: 5 })])
      ]
    },
    {
      id: "flashcards", name: "Quiz practice", category: "education", icon: "school",
      description: "Practice quizzes by topic with scores, short review notes and an exam countdown.",
      features: ["Quizzes by topic", "Best score saved", "Review notes", "Exam countdown"],
      keywords: "quiz exam review reviewer flashcards practice test school board exam",
      theme: { primary: "#4338CA", onPrimary: "#FFFFFF", background: "#F5F5FF", surface: "#FFFFFF", text: "#1E1B4B", muted: "#5D5B7A", accent: "#F472B6", font: "system", headingFont: "rounded", radius: 16 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Review Buddy", "home", [b("hero", { title: "Practice a little every day", subtitle: "Pick a topic and test yourself.", align: "center", buttonLabel: "Start a quiz", action: go("math"), image: "" }), b("countdown", { title: "Exam day in", date: "", doneText: "Good luck today!" })]),
        pg("math", "Math", "chart", [b("quiz", { title: "Math basics", questions: [{ q: "What is 15% of 200?", options: "15, 30, 45", answer: 2 }, { q: "What is 7 × 8?", options: "54, 56, 64", answer: 2 }, { q: "What is the square root of 81?", options: "8, 9, 11", answer: 2 }] })]),
        pg("science", "Science", "leaf", [b("quiz", { title: "Science", questions: [{ q: "What gas do plants take in?", options: "Oxygen, Carbon dioxide, Nitrogen", answer: 2 }, { q: "What is H2O?", options: "Salt, Water, Air", answer: 2 }] })]),
        pg("notes", "Review notes", "book", [b("text", { text: "**Percent:** multiply by the percent, then divide by 100.\n\n**Photosynthesis:** plants turn light, water and carbon dioxide into food and oxygen.", card: true }), b("notes", { title: "My notes", placeholder: "Add what you want to remember…" })])
      ]
    },
    {
      id: "organization", name: "Organization news", category: "community", icon: "users",
      description: "Announcements, a weekly schedule, ways to give or volunteer, and contact details for your group.",
      features: ["Announcements", "Weekly schedule", "Volunteer form", "Links and contact"],
      keywords: "church parish organization ngo school association homeowners announcements volunteer",
      theme: { primary: "#7C2D12", onPrimary: "#FFFFFF", background: "#FFF8F1", surface: "#FFFFFF", text: "#2A140A", muted: "#7A5A49", accent: "#D97706", font: "serif", headingFont: "serif", radius: 12 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Our Community", "home", [b("hero", { title: "Welcome, neighbor", subtitle: "News, gatherings and ways to help.", align: "center", buttonLabel: "See this week", action: go("schedule"), image: "" }), b("heading", { text: "Announcements", size: "m" }), b("list", { items: [{ title: "Clean-up drive on Saturday", subtitle: "Meet at the hall at 7 AM.", meta: "", icon: "leaf", image: "", action: none }, { title: "Food pantry is open", subtitle: "Every Wednesday afternoon.", meta: "", icon: "gift", image: "", action: none }] })]),
        pg("schedule", "Schedule", "calendar", [b("schedule", { items: [{ time: "Sun 09:00", title: "Main gathering", detail: "Hall" }, { time: "Wed 15:00", title: "Food pantry", detail: "Side room" }, { time: "Fri 19:00", title: "Youth night", detail: "Garden" }] })]),
        pg("help", "Volunteer", "heart", [b("form", { title: "I'd like to help", fields: [{ label: "Name", type: "text", required: true }, { label: "Phone", type: "tel", required: true }, { label: "How can you help?", type: "select", options: "Events, Food pantry, Teaching, Anything", required: true }], submitLabel: "Send", sendTo: "", successText: "Thank you! We'll get in touch." })]),
        pg("contact", "Contact", "pin", [b("contact", { phone: "+63 912 000 0000", email: "office@example.com", whatsapp: "", address: "1 Main Road, Your Town", hours: "Office: Mon–Fri 9:00–17:00" }), b("links", { items: [{ label: "Facebook page", icon: "globe", action: { type: "url", value: "https://facebook.com" } }] })])
      ]
    },
    {
      id: "savings", name: "Savings goals", category: "finance", icon: "wallet",
      description: "Track spending by category, keep your savings goals in view, and count down to payday.",
      features: ["Spending tracker", "Savings goals", "Payday countdown", "Money tips"],
      keywords: "savings money goals spending budget allowance payday ipon",
      theme: { primary: "#15803D", onPrimary: "#FFFFFF", background: "#F2FBF5", surface: "#FFFFFF", text: "#0D2716", muted: "#557060", accent: "#FBBF24", font: "rounded", headingFont: "rounded", radius: 18 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "My Savings", "home", [b("hero", { title: "Small steps, big goals", subtitle: "See where your money goes and what you're saving for.", align: "left", buttonLabel: "Add spending", action: go("spend"), image: "" }), b("stats", { items: [{ value: "₱5,000", label: "Goal this month" }, { value: "3", label: "Goals" }, { value: "12", label: "Days to payday" }] }), b("countdown", { title: "Payday in", date: "", doneText: "It's payday!" })]),
        pg("spend", "Spending", "money", [b("expenses", { title: "Spending", currency: "₱", categories: "Food, Transport, Bills, Fun, Savings" })]),
        pg("goals", "Goals", "trophy", [b("habits", { title: "Saved this week", habits: ["Put ₱100 in the jar", "No food delivery", "Cook at home"] }), b("list", { items: [{ title: "Emergency fund", subtitle: "₱20,000", meta: "40%", icon: "wallet", image: "", action: none }, { title: "New phone", subtitle: "₱15,000", meta: "25%", icon: "phone", image: "", action: none }] })]),
        pg("tips", "Tips", "info", [b("faq", { items: [{ q: "How much should I save?", a: "Start with 10% of what you earn, then raise it when you can." }, { q: "What is an emergency fund?", a: "Money for surprises, about 3 months of expenses." }] })])
      ]
    },
    {
      id: "fitness", name: "Workout plan", category: "health", icon: "activity",
      description: "Workouts for each day, an interval timer, a weekly habit tracker and progress at a glance.",
      features: ["Daily workouts", "Workout timer", "Habit tracker", "Progress numbers"],
      keywords: "fitness gym workout exercise training coach home workout running",
      theme: { primary: "#DC2626", onPrimary: "#FFFFFF", background: "#FEF6F6", surface: "#FFFFFF", text: "#2B0F0F", muted: "#7A5656", accent: "#111827", font: "condensed", headingFont: "condensed", radius: 14 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Fit Daily", "home", [b("hero", { title: "Stronger in 20 minutes", subtitle: "Simple workouts you can do at home.", align: "left", buttonLabel: "Today's workout", action: go("train"), image: "" }), b("stats", { items: [{ value: "20", label: "Minutes" }, { value: "4", label: "Days a week" }, { value: "0", label: "Equipment" }] })]),
        pg("train", "Workouts", "activity", [b("cards", { columns: 2, items: [{ title: "Full body", text: "Squats, push-ups, planks", icon: "activity", image: "", action: none }, { title: "Cardio", text: "Jumping jacks, high knees", icon: "fire", image: "", action: none }, { title: "Core", text: "Crunches, side planks", icon: "star", image: "", action: none }, { title: "Stretch", text: "10 minutes to cool down", icon: "leaf", image: "", action: none }] }), b("timer", { title: "Workout", minutes: 20 })]),
        pg("track", "Track", "check", [b("habits", { title: "This week", habits: ["Work out", "Drink 8 glasses of water", "Sleep 7 hours"] }), b("notes", { title: "Progress notes", placeholder: "Weight, reps, how you feel…" })])
      ]
    },
    {
      id: "wedding", name: "Wedding invitation", category: "events", icon: "heart",
      description: "Your love story, a countdown, the day's program, a photo gallery and an RSVP form for guests.",
      features: ["Countdown to the day", "Program and venue", "Photo gallery", "RSVP form"],
      keywords: "wedding invitation rsvp debut birthday party celebration couple",
      theme: { primary: "#9D5C63", onPrimary: "#FFFFFF", background: "#FFF9F7", surface: "#FFFFFF", text: "#3A2326", muted: "#8A6B6E", accent: "#D4A373", font: "serif", headingFont: "serif", radius: 20 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Ana and Leo", "heart", [b("hero", { title: "We're getting married", subtitle: "Join us as we say yes.", align: "center", buttonLabel: "RSVP", action: go("rsvp"), image: "" }), b("countdown", { title: "The big day is in", date: "", doneText: "Today's the day!" }), b("text", { text: "We met at a friend's birthday party and have been laughing together ever since.", card: true })]),
        pg("day", "The day", "calendar", [b("schedule", { items: [{ time: "15:00", title: "Ceremony", detail: "Garden chapel" }, { time: "17:00", title: "Cocktails", detail: "Terrace" }, { time: "18:30", title: "Dinner and dancing", detail: "Grand hall" }] }), b("contact", { phone: "", email: "", whatsapp: "", address: "Garden Venue, Tagaytay", hours: "" })]),
        pg("photos", "Photos", "camera", [b("gallery", { images: [{ src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }] })]),
        pg("rsvp", "RSVP", "check", [b("form", { title: "Will you come?", fields: [{ label: "Your name", type: "text", required: true }, { label: "Attending", type: "select", options: "Yes, with joy, Sadly no", required: true }, { label: "Number of guests", type: "number", required: false }, { label: "Message for the couple", type: "textarea", required: false }], submitLabel: "Send RSVP", sendTo: "", successText: "Thank you! We can't wait to see you." })])
      ]
    },
    {
      id: "band", name: "Music and podcast", category: "media", icon: "music",
      description: "Latest episodes or songs, upcoming shows, a gallery and links to where people can listen.",
      features: ["Episodes or songs", "Upcoming shows", "Gallery", "Listen links"],
      keywords: "music band artist podcast songs episodes gigs radio dj",
      theme: { primary: "#111827", onPrimary: "#FFFFFF", background: "#0B0F19", surface: "#151B2B", text: "#F3F4F6", muted: "#9CA3AF", accent: "#A78BFA", font: "system", headingFont: "condensed", radius: 14 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Night Signals", "home", [b("hero", { title: "New episode every Friday", subtitle: "Stories and songs from the city at night.", align: "left", buttonLabel: "Listen", action: go("listen"), image: "" }), b("cards", { columns: 2, items: [{ title: "Episode 12", text: "Late trains", icon: "play", image: "", action: go("listen") }, { title: "Episode 11", text: "Rooftops", icon: "play", image: "", action: go("listen") }] })]),
        pg("listen", "Listen", "music", [b("list", { items: [{ title: "Late trains", subtitle: "Episode 12 · 32 min", meta: "", icon: "play", image: "", action: none }, { title: "Rooftops", subtitle: "Episode 11 · 28 min", meta: "", icon: "play", image: "", action: none }, { title: "Rain on tin", subtitle: "Episode 10 · 35 min", meta: "", icon: "play", image: "", action: none }] }), b("links", { items: [{ label: "Listen on Spotify", icon: "music", action: { type: "url", value: "https://open.spotify.com" } }, { label: "Watch on YouTube", icon: "play", action: { type: "url", value: "https://youtube.com" } }] })]),
        pg("shows", "Shows", "ticket", [b("schedule", { items: [{ time: "Jan 18", title: "Live taping", detail: "Café Luna" }, { time: "Feb 2", title: "Acoustic night", detail: "The Loft" }] }), b("gallery", { images: [{ src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }] })])
      ]
    },
    {
      id: "kids", name: "Kids learning games", category: "games", icon: "star",
      description: "A picture memory game, a counting quiz and a colours quiz for little learners, all offline.",
      features: ["Memory game", "Counting quiz", "Colours quiz", "Big friendly buttons"],
      keywords: "kids children learning games toddler preschool counting colours memory",
      theme: { primary: "#2563EB", onPrimary: "#FFFFFF", background: "#FFFBEA", surface: "#FFFFFF", text: "#1E293B", muted: "#64748B", accent: "#F59E0B", font: "rounded", headingFont: "rounded", radius: 24 },
      nav: { type: "tabs" },
      pages: [
        pg("memory", "Pairs", "grid", [b("memory", { title: "Find the pairs", icons: "heart, star, music, leaf, gift, coffee" })]),
        pg("count", "Count", "chart", [b("quiz", { title: "Let's count", questions: [{ q: "How many legs does a cat have?", options: "Two, Four, Six", answer: 2 }, { q: "What comes after 7?", options: "6, 8, 9", answer: 2 }, { q: "How many fingers on one hand?", options: "Four, Five, Ten", answer: 2 }] })]),
        pg("colours", "Colours", "sparkle", [b("quiz", { title: "Colours", questions: [{ q: "What colour is the sky on a sunny day?", options: "Blue, Red, Green", answer: 1 }, { q: "What colour is a banana?", options: "Purple, Yellow, Black", answer: 2 }] })])
      ]
    },
    {
      id: "linkpage", name: "Link page", category: "personal", icon: "link",
      description: "One page with your photo, a short bio, all your links and a way to contact you, like a link-in-bio.",
      features: ["Photo and short bio", "All your links", "Gallery", "Contact buttons"],
      keywords: "link in bio links profile creator influencer social media personal page",
      theme: { primary: "#DB2777", onPrimary: "#FFFFFF", background: "#FFF5FA", surface: "#FFFFFF", text: "#3B0A24", muted: "#8A5A73", accent: "#7C3AED", font: "rounded", headingFont: "rounded", radius: 22 },
      nav: { type: "none" },
      pages: [
        pg("home", "Mika Reyes", "user", [b("hero", { title: "Hi, I'm Mika", subtitle: "Food, travel and everyday finds.", align: "center", buttonLabel: "", action: none, image: "" }), b("links", { items: [{ label: "Instagram", icon: "camera", action: { type: "url", value: "https://instagram.com" } }, { label: "TikTok", icon: "play", action: { type: "url", value: "https://tiktok.com" } }, { label: "YouTube", icon: "play", action: { type: "url", value: "https://youtube.com" } }, { label: "My shop", icon: "bag", action: { type: "url", value: "https://example.com" } }] }), b("gallery", { images: [{ src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }] }), b("contact", { phone: "", email: "hello@example.com", whatsapp: "", address: "", hours: "" })])
      ]
    },
    {
      id: "resume", name: "Resume and profile", category: "personal", icon: "briefcase",
      description: "Your experience, skills, projects and contact details as an app you can share with employers.",
      features: ["Experience timeline", "Skills", "Projects with pictures", "Contact form"],
      keywords: "resume cv profile portfolio job application freelancer skills experience",
      theme: { primary: "#334155", onPrimary: "#FFFFFF", background: "#F8FAFC", surface: "#FFFFFF", text: "#0F172A", muted: "#64748B", accent: "#0EA5E9", font: "system", headingFont: "serif", radius: 12 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Jordan Cruz", "user", [b("hero", { title: "Jordan Cruz", subtitle: "Designer and front-end developer in Cebu.", align: "left", buttonLabel: "Contact me", action: go("contact"), image: "" }), b("stats", { items: [{ value: "6", label: "Years" }, { value: "40+", label: "Projects" }, { value: "12", label: "Clients" }] })]),
        pg("work", "Experience", "briefcase", [b("schedule", { items: [{ time: "2023–now", title: "Lead designer", detail: "Studio North" }, { time: "2020–2023", title: "Front-end developer", detail: "Bright Apps" }, { time: "2018–2020", title: "Junior designer", detail: "Freelance" }] }), b("cards", { columns: 2, items: [{ title: "Booking app", text: "Design and build", icon: "calendar", image: "", action: none }, { title: "Shop website", text: "Branding and site", icon: "shop", image: "", action: none }] })]),
        pg("skills", "Skills", "star", [b("list", { items: [{ title: "Interface design", subtitle: "Figma, prototyping", meta: "Expert", icon: "edit", image: "", action: none }, { title: "Front-end", subtitle: "HTML, CSS, JavaScript", meta: "Advanced", icon: "globe", image: "", action: none }, { title: "Branding", subtitle: "Logos, colour, type", meta: "Advanced", icon: "sparkle", image: "", action: none }] })]),
        pg("contact", "Contact", "mail", [b("form", { title: "Say hello", fields: [{ label: "Name", type: "text", required: true }, { label: "Email", type: "email", required: true }, { label: "Message", type: "textarea", required: true }], submitLabel: "Send", sendTo: "", successText: "Thanks! I'll reply soon." })])
      ]
    }
  ];
  /* Sample pictures: templates show drawn pictures until people put in their own photos. */

  /* Bonus templates for instApped Pro. Anyone can look at them; using one needs a Pro license. */
  var soon = new Date(Date.now() + 21 * 864e5).toISOString().slice(0, 16);
  var PRO = [
    {
      id: "restaurant", name: "Restaurant with menu", category: "pro", pro: true, icon: "coffee",
      description: "A full restaurant app: menu with pictures, opening hours, table reservations and delivery buttons.",
      features: ["Menu with pictures and prices", "Table reservation form", "Opening hours", "Call, WhatsApp and map buttons"],
      keywords: "restaurant food menu dining reservation table delivery",
      theme: { primary: "#8C2F1B", onPrimary: "#FFFFFF", background: "#FBF6F1", surface: "#FFFFFF", text: "#2A1A14", muted: "#7A655B", accent: "#E0A23B", font: "serif", headingFont: "serif", radius: 14 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Casa Lumo", "home", [
          b("hero", { title: "Slow-cooked, served warm", subtitle: "Filipino-Spanish kitchen since 2012.", align: "center", buttonLabel: "Reserve a table", action: go("reserve"), image: "" }),
          b("cards", { columns: 2, items: [{ title: "Paella negra", text: "₱680", icon: "star", image: "", action: go("menu") }, { title: "Lechon kawali", text: "₱420", icon: "star", image: "", action: go("menu") }, { title: "Churros", text: "₱180", icon: "star", image: "", action: go("menu") }, { title: "Sangria", text: "₱250", icon: "star", image: "", action: go("menu") }] }),
          b("stats", { items: [{ value: "4.8", label: "Rating" }, { value: "12 yrs", label: "Cooking" }, { value: "30 min", label: "Delivery" }] })
        ]),
        pg("menu", "Menu", "list", [
          b("heading", { text: "Mains", size: "m" }),
          b("list", { items: [{ title: "Paella negra", subtitle: "Squid ink rice, good for 2", meta: "₱680", icon: "check", image: "", action: none }, { title: "Lechon kawali", subtitle: "Crispy pork belly", meta: "₱420", icon: "check", image: "", action: none }, { title: "Garlic prawns", subtitle: "With bread", meta: "₱390", icon: "check", image: "", action: none }] }),
          b("heading", { text: "Desserts and drinks", size: "m" }),
          b("list", { items: [{ title: "Churros", subtitle: "Chocolate dip", meta: "₱180", icon: "check", image: "", action: none }, { title: "Sangria", subtitle: "By the glass", meta: "₱250", icon: "check", image: "", action: none }] })
        ]),
        pg("reserve", "Reserve", "calendar", [
          b("form", { title: "Reserve a table", fields: [{ label: "Name", type: "text", required: true }, { label: "Phone", type: "tel", required: true }, { label: "Date", type: "date", required: true }, { label: "Time", type: "text", required: true }, { label: "Guests", type: "number", required: true }, { label: "Notes", type: "textarea", required: false }], submitLabel: "Reserve", sendTo: "", successText: "Thank you! We'll text you to confirm." })
        ]),
        pg("visit", "Visit", "info", [
          b("schedule", { items: [{ time: "Mon–Thu", title: "11:00–22:00", detail: "Kitchen closes 21:30" }, { time: "Fri–Sun", title: "10:00–23:00", detail: "Live music on Saturdays" }] }),
          b("contact", { phone: "+63 912 000 2222", email: "hello@example.com", whatsapp: "+63 912 000 2222", address: "12 Sample Street, Cebu City", hours: "Every day" })
        ])
      ]
    },
    {
      id: "realestate", name: "Property listings", category: "pro", pro: true, icon: "home",
      description: "Show homes for sale or rent with photos, key facts and a viewing request form.",
      features: ["Listings with photos", "Photo gallery", "Viewing request form", "Agent contact buttons"],
      keywords: "real estate property house home condo rent sale agent city",
      theme: { primary: "#0F4C5C", onPrimary: "#FFFFFF", background: "#F4F7F7", surface: "#FFFFFF", text: "#112A30", muted: "#5D7479", accent: "#E36414", font: "system", headingFont: "system", radius: 12 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Haven Homes", "home", [
          b("hero", { title: "Find a home that fits", subtitle: "Houses and condos across Metro Cebu.", align: "left", buttonLabel: "See listings", action: go("listings"), image: "" }),
          b("stats", { items: [{ value: "120+", label: "Listings" }, { value: "15", label: "Cities" }, { value: "9 yrs", label: "Experience" }] })
        ]),
        pg("listings", "Listings", "list", [
          b("cards", { columns: 1, items: [{ title: "2-bedroom condo, IT Park", text: "₱25,000 a month · 58 m²", icon: "home", image: "", action: go("view") }, { title: "3-bedroom house, Talisay", text: "₱6.8M · 140 m² lot", icon: "home", image: "", action: go("view") }, { title: "Studio near the beach", text: "₱14,000 a month · 26 m²", icon: "home", image: "", action: go("view") }] })
        ]),
        pg("gallery", "Photos", "image", [b("gallery", { images: [{ src: "", caption: "Living room" }, { src: "", caption: "Kitchen" }, { src: "", caption: "Bedroom" }, { src: "", caption: "View" }] })]),
        pg("view", "Book a viewing", "calendar", [
          b("form", { title: "Book a viewing", fields: [{ label: "Name", type: "text", required: true }, { label: "Phone", type: "tel", required: true }, { label: "Which property?", type: "text", required: true }, { label: "Preferred date", type: "date", required: true }], submitLabel: "Request viewing", sendTo: "", successText: "Thanks! Our agent will call you." }),
          b("contact", { phone: "+63 912 000 3333", email: "agent@example.com", whatsapp: "+63 912 000 3333", address: "", hours: "Mon–Sat 9:00–18:00" })
        ])
      ]
    },
    {
      id: "clinic", name: "Clinic appointments", category: "pro", pro: true, icon: "activity",
      description: "Services, doctors' schedules, an appointment form and answers to common questions.",
      features: ["Services and fees", "Doctors' schedule", "Appointment form", "Questions and answers"],
      keywords: "clinic doctor dental health appointment medical wellness",
      theme: { primary: "#2A6F97", onPrimary: "#FFFFFF", background: "#F2F7FB", surface: "#FFFFFF", text: "#12263A", muted: "#5A6F82", accent: "#2BB3A3", font: "system", headingFont: "system", radius: 16 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "CarePoint", "home", [
          b("hero", { title: "Care that fits your day", subtitle: "Book a check-up in under a minute.", align: "left", buttonLabel: "Book now", action: go("book"), image: "" }),
          b("cards", { columns: 2, items: [{ title: "Check-up", text: "₱500", icon: "activity", image: "", action: go("book") }, { title: "Dental", text: "₱800", icon: "activity", image: "", action: go("book") }, { title: "Lab tests", text: "from ₱300", icon: "activity", image: "", action: go("book") }, { title: "Vaccines", text: "Ask us", icon: "activity", image: "", action: go("book") }] })
        ]),
        pg("doctors", "Doctors", "users", [b("schedule", { items: [{ time: "Mon, Wed", title: "Dr. Santos", detail: "General medicine · 9:00–15:00" }, { time: "Tue, Thu", title: "Dr. Reyes", detail: "Dentistry · 10:00–17:00" }, { time: "Sat", title: "Dr. Lim", detail: "Pediatrics · 9:00–12:00" }] })]),
        pg("book", "Book", "calendar", [b("form", { title: "Book an appointment", fields: [{ label: "Name", type: "text", required: true }, { label: "Phone", type: "tel", required: true }, { label: "Service", type: "select", options: "Check-up, Dental, Lab tests, Vaccines", required: true }, { label: "Date", type: "date", required: true }], submitLabel: "Book", sendTo: "", successText: "Booked! We'll text you a reminder." })]),
        pg("faq", "Help", "info", [b("faq", { items: [{ q: "Do you take walk-ins?", a: "Yes, but booked patients go first." }, { q: "Do you accept HMOs?", a: "We accept most major HMOs. Ask us about yours." }] }), b("contact", { phone: "+63 912 000 4444", email: "", whatsapp: "+63 912 000 4444", address: "Sample Medical Building", hours: "Mon–Sat 8:00–17:00" })])
      ]
    },
    {
      id: "gym", name: "Gym and classes", category: "pro", pro: true, icon: "activity",
      description: "Class timetable, membership plans, a countdown to your next challenge and a sign-up form.",
      features: ["Class timetable", "Membership plans", "Challenge countdown", "Sign-up form"],
      keywords: "gym fitness classes yoga workout membership",
      theme: { primary: "#111827", onPrimary: "#FFFFFF", background: "#F5F5F4", surface: "#FFFFFF", text: "#111827", muted: "#6B7280", accent: "#F97316", font: "system", headingFont: "system", radius: 10 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Forge Gym", "home", [
          b("hero", { title: "Stronger every week", subtitle: "Classes from 6 AM, every day.", align: "left", buttonLabel: "Join now", action: go("join"), image: "" }),
          b("countdown", { title: "30-day challenge starts in", date: soon, doneText: "The challenge has started!" })
        ]),
        pg("classes", "Classes", "calendar", [b("schedule", { items: [{ time: "06:00", title: "HIIT", detail: "45 min · Coach Ana" }, { time: "12:15", title: "Yoga flow", detail: "60 min · Coach Mia" }, { time: "18:30", title: "Strength", detail: "60 min · Coach Jun" }] })]),
        pg("plans", "Plans", "star", [b("list", { items: [{ title: "Day pass", subtitle: "Any class today", meta: "₱250", icon: "check", image: "", action: go("join") }, { title: "Monthly", subtitle: "Unlimited classes", meta: "₱2,200", icon: "check", image: "", action: go("join") }, { title: "Yearly", subtitle: "Two months free", meta: "₱22,000", icon: "check", image: "", action: go("join") }] })]),
        pg("join", "Join", "user", [b("form", { title: "Join Forge Gym", fields: [{ label: "Name", type: "text", required: true }, { label: "Phone", type: "tel", required: true }, { label: "Plan", type: "select", options: "Day pass, Monthly, Yearly", required: true }], submitLabel: "Sign me up", sendTo: "", successText: "Welcome! See you at the gym." })])
      ]
    },
    {
      id: "academy", name: "Online academy", category: "pro", pro: true, icon: "school",
      description: "Courses with lessons, a practice quiz, a class schedule and an enrollment form.",
      features: ["Course catalog", "Practice quiz", "Class schedule", "Enrollment form"],
      keywords: "school academy course tutoring lessons students study",
      theme: { primary: "#4338CA", onPrimary: "#FFFFFF", background: "#F5F5FF", surface: "#FFFFFF", text: "#1E1B4B", muted: "#6366A0", accent: "#F59E0B", font: "system", headingFont: "system", radius: 14 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "BrightPath Academy", "home", [
          b("hero", { title: "Learn at your own pace", subtitle: "Short lessons, real teachers.", align: "center", buttonLabel: "Browse courses", action: go("courses"), image: "" }),
          b("stats", { items: [{ value: "40+", label: "Courses" }, { value: "3k", label: "Students" }, { value: "4.9", label: "Rating" }] })
        ]),
        pg("courses", "Courses", "school", [b("cards", { columns: 2, items: [{ title: "English writing", text: "8 lessons", icon: "school", image: "", action: go("enroll") }, { title: "Basic math", text: "10 lessons", icon: "school", image: "", action: go("enroll") }, { title: "Coding for kids", text: "12 lessons", icon: "school", image: "", action: go("enroll") }, { title: "Public speaking", text: "6 lessons", icon: "school", image: "", action: go("enroll") }] })]),
        pg("practice", "Practice", "star", [b("quiz", { title: "Warm-up quiz", questions: [{ q: "What is 7 × 8?", options: "54, 56, 64", answer: 2 }, { q: "Which is a noun?", options: "run, happy, river", answer: 3 }] })]),
        pg("enroll", "Enroll", "user", [b("schedule", { items: [{ time: "Sat 9:00", title: "English writing", detail: "Online" }, { time: "Sun 14:00", title: "Coding for kids", detail: "Online" }] }), b("form", { title: "Enroll", fields: [{ label: "Student name", type: "text", required: true }, { label: "Email", type: "email", required: true }, { label: "Course", type: "select", options: "English writing, Basic math, Coding for kids, Public speaking", required: true }], submitLabel: "Enroll", sendTo: "", successText: "You're enrolled! Check your email." })])
      ]
    },
    {
      id: "tours", name: "Travel and tours", category: "pro", pro: true, icon: "globe",
      description: "Tour packages with photos, a trip countdown, an itinerary and a booking form.",
      features: ["Tour packages", "Photo gallery", "Day-by-day itinerary", "Booking form"],
      keywords: "travel tours trip island beach nature itinerary booking",
      theme: { primary: "#0E7490", onPrimary: "#FFFFFF", background: "#F0FAFB", surface: "#FFFFFF", text: "#0B2A33", muted: "#4F7480", accent: "#F4A261", font: "system", headingFont: "system", radius: 18 },
      nav: { type: "tabs" },
      pages: [
        pg("home", "Island Hop", "home", [
          b("hero", { title: "Your next island is waiting", subtitle: "Small-group tours, all-in prices.", align: "left", buttonLabel: "See tours", action: go("tours"), image: "" }),
          b("countdown", { title: "Next group trip leaves in", date: soon, doneText: "We're on the boat!" })
        ]),
        pg("tours", "Tours", "globe", [b("cards", { columns: 1, items: [{ title: "Bantayan 3 days", text: "₱6,900 per person", icon: "globe", image: "", action: go("book") }, { title: "Moalboal sardine run", text: "₱2,400 per person", icon: "globe", image: "", action: go("book") }, { title: "Bohol countryside", text: "₱3,500 per person", icon: "globe", image: "", action: go("book") }] })]),
        pg("photos", "Photos", "image", [b("gallery", { images: [{ src: "", caption: "Beach" }, { src: "", caption: "Reef" }, { src: "", caption: "Sunset" }, { src: "", caption: "Group" }] }), b("schedule", { items: [{ time: "Day 1", title: "Arrival and beach", detail: "Hotel check-in" }, { time: "Day 2", title: "Island hopping", detail: "Lunch included" }, { time: "Day 3", title: "Free morning", detail: "Back by 6 PM" }] })]),
        pg("book", "Book", "calendar", [b("form", { title: "Book a tour", fields: [{ label: "Name", type: "text", required: true }, { label: "Phone", type: "tel", required: true }, { label: "Tour", type: "select", options: "Bantayan 3 days, Moalboal sardine run, Bohol countryside", required: true }, { label: "People", type: "number", required: true }, { label: "Date", type: "date", required: true }], submitLabel: "Book", sendTo: "", successText: "Thanks! We'll confirm by text." })])
      ]
    }
  ];
  PRO.forEach(function (t) { TEMPLATES.push(t); });
  var SMP = root.IABuilderSamples || (typeof module !== "undefined" && module.exports && typeof require === "function" ? require("./samples.js") : null);
  function fill(t) {
    if (!SMP) return;
    var c = [t.theme.primary, t.theme.accent, "#FFFFFF"], n = 0;
    function pic(text) { return SMP.pic(SMP.guess(text + " " + t.keywords), [c[0], c[1], c[2]], { k: n++ }); }
    t.pages.forEach(function (pg) {
      pg.blocks.forEach(function (bl) {
        var pr = bl.props;
        if (bl.type === "hero" && !pr.image) pr.image = SMP.pic(SMP.guess(pr.title + " " + t.name + " " + t.keywords), c);
        if (bl.type === "image" && !pr.src) pr.src = pic(pr.caption || t.name);
        if (bl.type === "cards") (pr.items || []).forEach(function (it, i) { if (!it.image) it.image = SMP.pic(SMP.guess(it.title + " " + it.text) !== "photo" ? SMP.guess(it.title + " " + it.text) : SMP.guess(t.keywords), i % 2 ? [c[1], c[0], c[2]] : c); });
        if (bl.type === "gallery") { var kinds = ["photo", "people", "nature", "city", "travel", "food"], first = SMP.guess(t.keywords); (pr.images || []).forEach(function (g, i) { if (!g.src) g.src = SMP.pic(i ? kinds[i % kinds.length] : first, i); }); }
        if (bl.type === "list") (pr.items || []).forEach(function (it) { var k = SMP.guess(it.title + " " + it.subtitle); if (!it.image && /product|food|coffee|shop|beauty|music|fitness/.test(k) && /business|media|health/.test(t.category)) it.image = SMP.pic(k, c); });
      });
    });
    t.cover = (t.pages[0].blocks.filter(function (bl) { return bl.type === "hero"; })[0] || { props: {} }).props.image || SMP.pic(SMP.guess(t.name + " " + t.keywords), c);
  }
  /* Each template gets its own design style (see LOOKS in runtime.js), so they don't all look alike. */
  var LOOK = { cafe: "paper", services: "flat", planner: "soft", course: "classic", club: "bold", budget: "flat", wellness: "soft", event: "night", portfolio: "paper", minigames: "bold", store: "flat", notes: "paper", flashcards: "bold", organization: "classic", savings: "soft", fitness: "night", wedding: "paper", band: "night", kids: "bold", linkpage: "soft", resume: "flat", restaurant: "paper", realestate: "flat", clinic: "soft", gym: "night", academy: "classic", tours: "soft" };
  TEMPLATES.forEach(function (t) {
    t.theme.look = LOOK[t.id] || "classic";
    if (t.theme.look === "night") { t.theme.background = "#0E1120"; t.theme.surface = "#1E2338"; t.theme.text = "#F3F4FB"; t.theme.muted = "#A9AFC8"; }
  });
  TEMPLATES.forEach(fill);
  var api = { CATEGORIES: CATEGORIES, TEMPLATES: TEMPLATES };
  root.IABuilderTemplates = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
