// Use assets/Store images/ for all branch photos. Add floor photos under that floor's entry.
const storeImageFolder = window.sshPath("assets/Store%20images/");
const branches = {
  nehru: {
    name: "Selvan Steel House - Nehru Bazaar",
    address: "No. 28, Nehru Bazaar, Avadi, Chennai 600054",
    description: "Vessels, kitchen appliances, plasticware, glassware and kitchen accessories.",
    phone: "+917305991055",
    floors: [
      { code: "G", name: "Ground Floor", photos: [] },
      { code: "1", name: "1st Floor", photos: [] },
    ],
  },
  tnhb: {
    name: "Selvan Steel House - TNHB",
    address: "Plot No. 6/PC3-7, TNHB, Avadi, Chennai 600054",
    description: "Home and kitchen appliances, furniture and related household products.",
    phone: "+918190051055",
    floors: [
      { code: "G", name: "Ground Floor", photos: [
        ["tnhb1.jpg", "Refrigerators in floral and metallic finishes"],
        ["tnhb2.jpg", "Ceiling fan boxes, kitchen chimneys and gas stoves"],
        ["tnhb3.jpg", "Kitchen chimneys, gas stoves and boxed water heaters"],
        ["tnhb4.jpg", "Showroom aisle of mixer grinders and small kitchen appliances"],
        ["tnhb5.jpg", "Refrigerators on both sides of the showroom aisle"],
        ["tnhb6.jpg", "Front-loading washing machines on display"],
        ["tnhb7.jpg", "Cookware and wet grinders across the showroom floor"],
        ["tnhb9.jpg", "Air conditioners and televisions on display"],
        ["tnhb11.jpg", "Wall display of televisions"],
      ] },
      { code: "1", name: "1st Floor", photos: [
        ["tnhb8.jpg", "Dining furniture, beds and mirrored wardrobes"],
        ["tnhb13.jpg", "Wooden beds, mattresses and bean bags"],
      ] },
      { code: "2", name: "2nd Floor", photos: [
        ["tnhb15.jpg", "Chairs, desks and stacks of cushions"],
        ["tnhb16.jpg", "Office chairs and living room seating"],
        ["tnhb17.jpg", "Household racks and boxed appliances on shelves"],
        ["tnhb12.jpg", "Wooden cabinets and upholstered seating"],
        ["tnhb14.jpg", "Sofas, armchairs and recliners"],
      ] },
    ],
  },
  hotel: {
    name: "Selvan Hotel Mart & Service Centre",
    address: "No. 50, Thirumalai Rajapuram, Avadi, Chennai 600054",
    description: "Hotel and restaurant supplies, plus service for kitchen and small electrical appliances.",
    phone: "+918438351055",
    floors: [
      { code: "G", name: "Ground Floor", photos: [] },
    ],
  },
};
