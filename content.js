// All routes and page text live here. To add a page: add a route/sub entry
// below, then add a matching line in `pages`.
const zenvika = {
  routes: [
    { id: "home", label: "Home" },
    { id: "business", label: "For businesses", subs: [
      { id: "solo", label: "Solo owner" },
      { id: "team", label: "Small team" },
      { id: "large", label: "Large company" },
    ]},
    { id: "features", label: "Features", subs: [
      { id: "profile", label: "Company page" },
      { id: "catalogue", label: "Catalogue" },
      { id: "posts", label: "Posts and offers" },
      { id: "media", label: "Media" },
      { id: "messages", label: "Messages" },
      { id: "reviews", label: "Reviews" },
      { id: "events", label: "Events" },
      { id: "staff", label: "Staff and roles" },
    ]},
    { id: "marketing", label: "How marketing works", subs: [
      { id: "local", label: "Local network" },
      { id: "google", label: "Google Ads" },
      { id: "results", label: "Results" },
      { id: "ai", label: "AI help" },
    ]},
    { id: "discover", label: "Discover" },
    { id: "apps", label: "Apps", subs: [
      { id: "nest", label: "Nest" },
      { id: "zenvika", label: "zenvika" },
      { id: "future", label: "Future apps" },
    ]},
    { id: "privacy", label: "Privacy and security", subs: [
      { id: "visitors", label: "For visitors" },
      { id: "businesses", label: "For businesses" },
      { id: "advertising", label: "Advertising" },
      { id: "security", label: "Security" },
    ]},
    { id: "pricing", label: "Pricing" },
    { id: "about", label: "About" },
    { id: "account", label: "Sign in", subs: [
      { id: "signin", label: "Sign in" },
      { id: "create", label: "Create company" },
    ]},
  ],

  // "route" or "route/sub": [title, lead, [bullets], [buttons]]
  pages: {
    "business/solo": ["For solo owners", "You run everything yourself, so everything is in one place.", [
      "You have full access to every tool from day one.",
      "Publish a company page, products and offers without a developer.",
      "Add staff later without rebuilding your account."]],
    "business/team": ["For small teams", "Add staff and choose exactly what each person can do.", [
      "Invite staff by email and give each person their own login.",
      "Switch features on or off per person.",
      "Require your approval before staff publish important things."]],
    "business/large": ["For larger companies", "Structure the company the way it really works.", [
      "Create managers, departments and custom roles.",
      "Set advertising spending limits per role.",
      "Review company activity and security events."]],

    "features/profile": ["Company page", "A public page customers can open without an account.", [
      "Short link and QR code for flyers, shop windows and WhatsApp.",
      "Opening hours, location, call and WhatsApp buttons.",
      "Findable through search engines."]],
    "features/catalogue": ["Products and services", "Show what you sell with prices and short descriptions.", [
      "Add, edit and hide items at any time.",
      "Group items into categories.",
      "Every item view is counted in your analytics."]],
    "features/posts": ["Posts, announcements and offers", "Tell customers what is new.", [
      "Publish posts and time-limited offers.",
      "Offers appear on your company page.",
      "Turn any offer into a campaign later."]],
    "features/media": ["Photos and videos", "One library for all your media.", [
      "Upload once, reuse in products, posts and events.",
      "Choose which images appear on your public page."]],
    "features/messages": ["Customer messages", "Customers can ask questions without creating an account.", [
      "One inbox for the whole team.",
      "Quick replies for common questions.",
      "Notifications when something needs a reply."]],
    "features/reviews": ["Reviews and feedback", "Let customers tell others about you.", [
      "Reply publicly to reviews.",
      "Report fake or abusive reviews for moderation."]],
    "features/events": ["Events and announcements", "Promote openings, sales and workshops.", [
      "Publish dates and details on your company page.",
      "Events show up in local discovery."]],
    "features/staff": ["Staff and roles", "The owner stays in control.", [
      "Create, edit, disable and remove staff accounts.",
      "Build custom roles such as Marketing Manager or Content Manager.",
      "Ownership and critical settings stay with the owner."]],

    "marketing/local": ["zenvika local network", "Promote to people in the areas you choose.", [
      "Pick a promotion, choose an area, set duration and budget.",
      "Review, then publish.",
      "Sponsored content is always clearly labelled."]],
    "marketing/google": ["Google Ads support", "Connect your own Google Ads account.", [
      "Available where Google's current APIs, policies and account rules allow.",
      "zenvika does not replace Google's ad network."]],
    "marketing/results": ["Results you can understand", "Simple summaries for busy owners.", [
      "Ad views, profile visits, product views and clicks.",
      "Shares where they can be measured.",
      "Campaign performance over time."]],
    "marketing/ai": ["AI help (planned)", "Not available yet.", [
      "Draft adverts from a short description.",
      "Write product descriptions and promotional posts.",
      "Suggest improvements based on campaign results."]],

    "apps/nest": ["Nest", "A Creator Hub app.", ["Download it from your app store."], ["Google Play", "App Store", "Learn more"]],
    "apps/zenvika": ["zenvika", "Build. Market. Grow.", ["Open the business platform in your browser."], ["Open platform"]],
    "apps/future": ["Future apps", "More products from Creator Hub are on the way.", ["Each app will have its own logo, description and download links."], ["Notify me"]],

    "privacy/visitors": ["Privacy for visitors", "You stay in control.", [
      "You can browse without an account.",
      "Location personalization is off until you allow it.",
      "You can change location and ad settings at any time."]],
    "privacy/businesses": ["Privacy for businesses", "Clear rules about your data.", [
      "Only the data the service needs is collected.",
      "Retention and deletion policies are defined before launch."]],
    "privacy/advertising": ["Privacy in advertising", "Useful ads that respect consent.", [
      "Businesses never receive a visitor's exact location.",
      "Reports use aggregated, anonymous numbers.",
      "Sponsored content is always labelled."]],
    "privacy/security": ["Security", "Designed in from the start.", [
      "Role-based access control and an activity log.",
      "Separate security boundaries between zenvika and other Creator Hub products.",
      "Legal and privacy text reviewed by professionals before launch."]],

    "pricing": ["Pricing", "To be decided. Planned ideas:", [
      "Free company presence.",
      "Optional paid promotion and featured placement.",
      "Optional premium tools for larger teams and analytics."]],
    "about": ["About Creator Hub", "Creator Hub is the home of Nest, zenvika and future apps.", [
      "Each product has its own backend and database.",
      "Shared login may come later, with clear security boundaries."]],
  },

  companies: [
    { name: "a$k Fresh Bakery", city: "Kampala", category: "Bakery", blurb: "Bread, cakes and snacks every morning." },
    { name: "Ntinda Tailors", city: "Kampala", category: "Tailoring", blurb: "School uniforms and custom suits." },
    { name: "Lakeview Salon", city: "Entebbe", category: "Salon", blurb: "Hair, nails and beauty treatments." },
    { name: "Nile Electronics", city: "Jinja", category: "Electronics", blurb: "Phones, chargers and repairs." },
    { name: "Mama Joy's Kitchen", city: "Kampala", category: "Restaurant", blurb: "Local dishes, lunch and catering." },
    { name: "Source Glam Studio", city: "Jinja", category: "Salon", blurb: "Braids, makeup and bridal packages." },
  ],
};
