/* instApped builder: complete apps and websites people can start from. © 2026 instApped. All rights reserved.
   Each one is a real, working HTML file in samples/ with its own design. It opens in the editor with all its code,
   keeps its data on the phone, and needs no internet. To add one: put the file in the folder and list it here.
   `name` must be the name used in the file's <title> and heading, because it's replaced with the person's own. */
(function (root) {
  "use strict";
  function app(id, name, label, icon, primary, accent, background, description, features, keywords) {
    return { id: "app-" + id, file: "/builder/samples/" + id + ".html", sample: name, name: label, icon: icon, category: "apps", description: description, features: features, keywords: keywords, theme: { primary: primary, accent: accent, background: background }, pages: [{ title: name }] };
  }
  function web(id, name, label, primary, accent, background, description, features, keywords) {
    return { id: id, file: "/website-builder/samples/" + id + ".html", web: true, sample: name, name: label, icon: "globe", category: "web", description: description, features: features, keywords: keywords, theme: { primary: primary, accent: accent, background: background }, pages: [{ title: name }] };
  }
  var APPS = [
    app("register", "Corner Register", "Store cash register", "shop", "#1f1a10", "#f6c945", "#f6c945", "Tap products to ring up a sale, see the change to give back, and keep the day's total.", ["Add your own products", "Works out the change", "Daily total"], "pos sari-sari store shop sell cashier inventory business"),
    app("booking", "Studio Liwa", "Salon booking", "calendar", "#5b1e36", "#dcb9bd", "#f3dfe0", "People choose a service, a day and a time. The booking goes to you as a text message.", ["Services with prices", "Open days and hours", "Booking by text"], "salon spa barber appointment schedule clinic business"),
    app("spend", "Small Change", "Spending tracker", "wallet", "#17301f", "#c8f26b", "#e9efe6", "Write down what you spend and see each month as a chart by category.", ["Chart by category", "Month by month", "Saved on the phone"], "budget expense money finance chart"),
    app("streaks", "Kept", "Habit streaks", "activity", "#0c1416", "#39e0b0", "#0c1416", "Mark habits each day, grow a streak, and see the last four months at a glance.", ["Streak counter", "History grid", "Today's progress ring"], "habit tracker daily goals health routine"),
    app("board", "Sticky Board", "Task board", "tasks", "#2f4b8f", "#ffd84d", "#2f4b8f", "Sticky notes in three columns. Move them from to do, to doing, to done.", ["Three columns", "Tap or drag to move", "Coloured notes"], "kanban todo project tasks productivity notes"),
    app("intervals", "Rounds", "Workout timer", "timer", "#0d0f05", "#d4ff2a", "#d4ff2a", "Work and rest rounds with a clock you can read from across the room.", ["Work, rest and rounds", "Beeps at each change", "Keeps the screen on"], "hiit tabata gym fitness interval exercise boxing"),
    app("cards", "Index Cards", "Study cards", "school", "#274c43", "#f2b84b", "#274c43", "Flip cards to study. The ones you know come back later, the ones you forget come back soon.", ["Add your own cards", "Smart repeat", "Progress bar"], "flashcards quiz learn language education review"),
    app("recipes", "The Recipe Tin", "Recipe book", "coffee", "#a63d24", "#f2c14e", "#f5eee2", "Find a dish by name or ingredient, change the servings, and tick off the steps.", ["Search ingredients", "Servings adjust amounts", "Steps to tick off"], "cook cooking food kitchen menu"),
    app("split", "Fair Share", "Bill splitter", "wallet", "#ff5b2e", "#241510", "#ff5b2e", "Split a bill and the tip between friends, rounded if you like.", ["Tip buttons", "Any number of people", "Round up"], "tip calculator restaurant money finance"),
    app("mood", "Weather Inside", "Mood diary", "heart", "#33364f", "#ffb83d", "#c9d8f0", "Choose today's weather, add a few words, and look back on the month.", ["Five moods", "Notes for each day", "Month calendar"], "journal diary feelings wellbeing health"),
    app("beats", "Step Eight", "Beat maker", "music", "#2a2822", "#e4572e", "#d9d4c9", "Tap the pads to build a beat from five sounds made right on the phone.", ["Five sounds", "Tempo control", "Saves your beat"], "music drum sequencer audio media"),
    app("snake", "Pocket Snake", "Snake game", "game", "#3b4252", "#a9bd68", "#3b4252", "The classic game on a little green screen, with buttons, swipes and a best score.", ["Buttons or swipes", "Gets faster", "Best score"], "arcade game retro play")
  ];
  var WEBSITES = [
    web("studio", "Forma Studio", "Portfolio", "#a8482c", "#efe6da", "#efe6da", "Huge type and a gallery of projects that open up close.", ["Project viewer", "Studio story", "Email link"], "architect designer photographer art work"),
    web("menu", "Daybreak", "Restaurant", "#0f4c4a", "#ffc53d", "#fff8ea", "A sunrise, a menu people can filter, and a sign that knows if you're open.", ["Menu filter", "Open or closed sign", "Map and phone"], "cafe food breakfast bar"),
    web("business", "Orbit Works", "Services", "#2436d9", "#e8ebff", "#ffffff", "Visitors tick what they need, see the price, and send you the quote.", ["Instant quote", "How it works", "Questions"], "agency company freelancer pricing"),
    web("store", "Clay House", "Online shop", "#33202a", "#f6c5b4", "#ffffff", "A catalogue with a bag that adds up and sends the order by email.", ["Shopping bag", "Orders by email", "Six products to replace"], "store catalogue products ecommerce sell"),
    web("event", "Night Market", "Event", "#ff3d81", "#fff04a", "#170b2e", "A loud poster with a countdown, a programme by the hour and a calendar button.", ["Countdown", "Programme", "Add to calendar"], "festival concert party gig"),
    web("product", "Quill", "App launch", "#5dffb1", "#126b47", "#06150f", "A launch page with a demo people can type in and a monthly or yearly price.", ["Live demo", "Price switch", "Feature tour"], "startup software saas landing"),
    web("journal", "Field Notes", "Magazine", "#3b6978", "#e8a87c", "#fbfaf7", "A front page like a newspaper, with full stories and a dark reading mode.", ["Front page", "Story pages", "Dark mode"], "blog news writing articles"),
    web("wedding", "Ines and Mateo", "Wedding", "#3d5a3f", "#edc4b3", "#fbf7ec", "An invitation, the plan for the day, and replies that come to your email.", ["Order of the day", "Replies by email", "Directions"], "marriage invitation rsvp celebration")
  ];
  var api = { APPS: APPS, WEBSITES: WEBSITES };
  root.IABuilderAppSamples = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
