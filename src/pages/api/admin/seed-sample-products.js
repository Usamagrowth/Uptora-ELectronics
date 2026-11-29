import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../lib/auth-options";
import { isAdminEmail } from "../../../lib/admin";
import { createProduct } from "../../../lib/db/products";

const sampleProducts = [
  // Phones & Tablets
  {
    name: "Samsung Galaxy S24 Ultra 5G",
    brand: "Samsung",
    category: "Phones & Tablets",
    subcategory: "Smartphones",
    price: 1250000,
    image: "https://images.jumia.com.ng/1234567-large-default/samsung-galaxy-s24-ultra-5g.jpg",
    description: "Samsung Galaxy S24 Ultra 5G with 12GB RAM, 512GB storage, 200MP camera, and 5000mAh battery.",
    specifications: {
      "Display": "6.8-inch Dynamic AMOLED 2X",
      "Processor": "Snapdragon 8 Gen 3",
      "RAM": "12GB",
      "Storage": "512GB",
      "Camera": "200MP + 12MP + 10MP + 50MP",
      "Battery": "5000mAh",
      "OS": "Android 14"
    },
    stock: 15,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "iPhone 15 Pro Max 256GB",
    brand: "Apple",
    category: "Phones & Tablets",
    subcategory: "Smartphones",
    price: 1450000,
    image: "https://images.jumia.com.ng/2345678-large-default/iphone-15-pro-max.jpg",
    description: "Apple iPhone 15 Pro Max with A17 Pro chip, 48MP camera system, and titanium design.",
    specifications: {
      "Display": "6.7-inch Super Retina XDR",
      "Processor": "A17 Pro",
      "RAM": "8GB",
      "Storage": "256GB",
      "Camera": "48MP + 12MP + 12MP",
      "Battery": "4422mAh",
      "OS": "iOS 17"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Samsung Galaxy Tab S9",
    brand: "Samsung",
    category: "Phones & Tablets",
    subcategory: "Tablets",
    price: 485000,
    image: "https://images.jumia.com.ng/3456789-large-default/samsung-galaxy-tab-s9.jpg",
    description: "Samsung Galaxy Tab S9 with 11-inch display, Snapdragon 8 Gen 2, and S Pen included.",
    specifications: {
      "Display": "11-inch Dynamic AMOLED 2X",
      "Processor": "Snapdragon 8 Gen 2",
      "RAM": "8GB",
      "Storage": "128GB",
      "Camera": "13MP + 6MP",
      "Battery": "8400mAh",
      "OS": "Android 13"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Tecno Phantom V Fold",
    brand: "Tecno",
    category: "Phones & Tablets",
    subcategory: "Smartphones",
    price: 650000,
    image: "https://images.jumia.com.ng/4567890-large-default/tecno-phantom-v-fold.jpg",
    description: "Tecno Phantom V Fold foldable smartphone with flexible display and 5G support.",
    specifications: {
      "Display": "7.8-inch Foldable AMOLED",
      "Processor": "Dimensity 9000+",
      "RAM": "12GB",
      "Storage": "256GB",
      "Camera": "50MP + 50MP + 32MP",
      "Battery": "5000mAh",
      "OS": "Android 13"
    },
    stock: 12,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Infinix Note 30 Pro",
    brand: "Infinix",
    category: "Phones & Tablets",
    subcategory: "Smartphones",
    price: 185000,
    image: "https://images.jumia.com.ng/5678901-large-default/infinix-note-30-pro.jpg",
    description: "Infinix Note 30 Pro with 68W fast charging, 108MP camera, and 120Hz display.",
    specifications: {
      "Display": "6.78-inch AMOLED 120Hz",
      "Processor": "Helio G99",
      "RAM": "8GB",
      "Storage": "256GB",
      "Camera": "108MP + 2MP + 2MP",
      "Battery": "5000mAh",
      "OS": "Android 13"
    },
    stock: 20,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  // Televisions
  {
    name: "Samsung 55-inch Crystal 4K UHD Smart TV",
    brand: "Samsung",
    category: "Televisions",
    subcategory: "LED TVs",
    price: 380000,
    image: "https://images.jumia.com.ng/6789012-large-default/samsung-55-inch-crystal-4k.jpg",
    description: "Samsung 55-inch Crystal 4K UHD Smart TV with HDR, Crystal Processor 4K, and built-in Alexa.",
    specifications: {
      "Display": "55-inch Crystal UHD 4K",
      "Resolution": "3840 x 2160",
      "HDR": "HDR10+",
      "Smart Features": "Tizen OS, Alexa, Bixby",
      "Connectivity": "WiFi, Bluetooth, 3 HDMI",
      "Sound": "20W Output"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "LG 65-inch NanoCell 4K Smart TV",
    brand: "LG",
    category: "Televisions",
    subcategory: "LED TVs",
    price: 520000,
    image: "https://images.jumia.com.ng/7890123-large-default/lg-65-inch-nanocell-4k.jpg",
    description: "LG 65-inch NanoCell 4K Smart TV with webOS, NanoCell display technology, and Dolby Vision.",
    specifications: {
      "Display": "65-inch NanoCell 4K",
      "Resolution": "3840 x 2160",
      "HDR": "Dolby Vision, HDR10",
      "Smart Features": "webOS, Google Assistant, Alexa",
      "Connectivity": "WiFi, Bluetooth, 4 HDMI",
      "Sound": "20W Output with AI Sound"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Hisense 43-inch A4 Series Full HD Smart TV",
    brand: "Hisense",
    category: "Televisions",
    subcategory: "LED TVs",
    price: 185000,
    image: "https://images.jumia.com.ng/8901234-large-default/hisense-43-inch-a4.jpg",
    description: "Hisense 43-inch A4 Series Full HD Smart TV with VIDAA OS and built-in apps.",
    specifications: {
      "Display": "43-inch Full HD",
      "Resolution": "1920 x 1080",
      "Smart Features": "VIDAA OS, Netflix, YouTube",
      "Connectivity": "WiFi, 2 HDMI, 1 USB",
      "Sound": "14W Output"
    },
    stock: 15,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Sony 50-inch Bravia 4K HDR Smart TV",
    brand: "Sony",
    category: "Televisions",
    subcategory: "LED TVs",
    price: 580000,
    image: "https://images.jumia.com.ng/9012345-large-default/sony-50-inch-bravia-4k.jpg",
    description: "Sony 50-inch Bravia 4K HDR Smart TV with Triluminos Display and Google TV.",
    specifications: {
      "Display": "50-inch 4K HDR",
      "Resolution": "3840 x 2160",
      "HDR": "HDR10, Dolby Vision",
      "Smart Features": "Google TV, Chromecast",
      "Connectivity": "WiFi, Bluetooth, 3 HDMI",
      "Sound": "20W Output"
    },
    stock: 6,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "TCL 55-inch P735 4K QLED Smart TV",
    brand: "TCL",
    category: "Televisions",
    subcategory: "QLED TVs",
    price: 320000,
    image: "https://images.jumia.com.ng/0123456-large-default/tcl-55-inch-p735-qled.jpg",
    description: "TCL 55-inch P735 4K QLED Smart TV with Google TV and Dolby Atmos.",
    specifications: {
      "Display": "55-inch QLED 4K",
      "Resolution": "3840 x 2160",
      "HDR": "Dolby Vision, HDR10, HDR10+",
      "Smart Features": "Google TV, Chromecast",
      "Connectivity": "WiFi, Bluetooth, 3 HDMI",
      "Sound": "30W with Dolby Atmos"
    },
    stock: 12,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  // Air Conditioners
  {
    name: "Samsung 1.5HP Split Air Conditioner",
    brand: "Samsung",
    category: "Air Conditioners",
    subcategory: "Split AC",
    price: 285000,
    image: "https://images.jumia.com.ng/1234568-large-default/samsung-1.5hp-split-ac.jpg",
    description: "Samsung 1.5HP Split Air Conditioner with digital display, turbo cooling, and energy saving mode.",
    specifications: {
      "Capacity": "1.5 HP",
      "Type": "Split",
      "Cooling Capacity": "12000 BTU",
      "Features": "Digital Display, Turbo Mode, Auto Clean",
      "Energy Rating": "Energy Efficient",
      "Refrigerant": "R410A"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "LG 1.5HP Dual Inverter Split AC",
    brand: "LG",
    category: "Air Conditioners",
    subcategory: "Split AC",
    price: 310000,
    image: "https://images.jumia.com.ng/2345679-large-default/lg-1.5hp-dual-inverter-ac.jpg",
    description: "LG 1.5HP Dual Inverter Split AC with smart diagnosis and low noise operation.",
    specifications: {
      "Capacity": "1.5 HP",
      "Type": "Split Inverter",
      "Cooling Capacity": "12000 BTU",
      "Features": "Dual Inverter, Smart Diagnosis, Low Noise",
      "Energy Rating": "4 Star",
      "Refrigerant": "R32"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Hisense 1HP Portable Air Conditioner",
    brand: "Hisense",
    category: "Air Conditioners",
    subcategory: "Portable AC",
    price: 185000,
    image: "https://images.jumia.com.ng/3456780-large-default/hisense-1hp-portable-ac.jpg",
    description: "Hisense 1HP Portable Air Conditioner with easy installation and remote control.",
    specifications: {
      "Capacity": "1 HP",
      "Type": "Portable",
      "Cooling Capacity": "9000 BTU",
      "Features": "Remote Control, Timer, Dehumidifier",
      "Energy Rating": "Energy Efficient",
      "Refrigerant": "R410A"
    },
    stock: 12,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Haier Thermocool 2HP Split AC",
    brand: "Haier",
    category: "Air Conditioners",
    subcategory: "Split AC",
    price: 345000,
    image: "https://images.jumia.com.ng/4567891-large-default/haier-2hp-split-ac.jpg",
    description: "Haier Thermocool 2HP Split Air Conditioner with self-cleaning and anti-corrosion coating.",
    specifications: {
      "Capacity": "2 HP",
      "Type": "Split",
      "Cooling Capacity": "18000 BTU",
      "Features": "Self Cleaning, Anti-Corrosion, Turbo Mode",
      "Energy Rating": "Energy Efficient",
      "Refrigerant": "R410A"
    },
    stock: 6,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Midea 1HP Floor Standing AC",
    brand: "Midea",
    category: "Air Conditioners",
    subcategory: "Floor Standing AC",
    price: 225000,
    image: "https://images.jumia.com.ng/5678902-large-default/midea-1hp-floor-standing-ac.jpg",
    description: "Midea 1HP Floor Standing Air Conditioner with 4-way airflow and sleep mode.",
    specifications: {
      "Capacity": "1 HP",
      "Type": "Floor Standing",
      "Cooling Capacity": "9000 BTU",
      "Features": "4-Way Airflow, Sleep Mode, Remote Control",
      "Energy Rating": "Energy Efficient",
      "Refrigerant": "R410A"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  // Refrigerators
  {
    name: "Samsung 253L Double Door Refrigerator",
    brand: "Samsung",
    category: "Refrigerators",
    subcategory: "Double Door",
    price: 385000,
    image: "https://images.jumia.com.ng/6789013-large-default/samsung-253l-double-door.jpg",
    description: "Samsung 253L Double Door Refrigerator with inverter technology and frost-free operation.",
    specifications: {
      "Capacity": "253 Liters",
      "Type": "Double Door",
      "Features": "Inverter, Frost-Free, Digital Display",
      "Energy Rating": "Energy Efficient",
      "Shelves": "Toughened Glass"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "LG 262L Frost-Free Double Door Fridge",
    brand: "LG",
    category: "Refrigerators",
    subcategory: "Double Door",
    price: 355000,
    image: "https://images.jumia.com.ng/7890124-large-default/lg-262l-frost-free.jpg",
    description: "LG 262L Frost-Free Double Door Refrigerator with smart inverter and multi-air flow.",
    specifications: {
      "Capacity": "262 Liters",
      "Type": "Double Door",
      "Features": "Smart Inverter, Frost-Free, Multi Air Flow",
      "Energy Rating": "3 Star",
      "Shelves": "Toughened Glass"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Hisense 195L Single Door Refrigerator",
    brand: "Hisense",
    category: "Refrigerators",
    subcategory: "Single Door",
    price: 165000,
    image: "https://images.jumia.com.ng/8901235-large-default/hisense-195l-single-door.jpg",
    description: "Hisense 195L Single Door Refrigerator with direct cool and lock system.",
    specifications: {
      "Capacity": "195 Liters",
      "Type": "Single Door",
      "Features": "Direct Cool, Lock System, Vegetable Drawer",
      "Energy Rating": "Energy Efficient",
      "Shelves": "Wire"
    },
    stock: 15,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Haier Thermocool 230L Chest Freezer",
    brand: "Haier",
    category: "Refrigerators",
    subcategory: "Chest Freezer",
    price: 245000,
    image: "https://images.jumia.com.ng/9012346-large-default/haier-230l-chest-freezer.jpg",
    description: "Haier Thermocool 230L Chest Freezer with fast freezing and low noise operation.",
    specifications: {
      "Capacity": "230 Liters",
      "Type": "Chest Freezer",
      "Features": "Fast Freezing, Low Noise, Power Indicator",
      "Energy Rating": "Energy Efficient",
      "Baskets": "1 Wire Basket"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Polytron 504L Side-by-Side Refrigerator",
    brand: "Polytron",
    category: "Refrigerators",
    subcategory: "Side-by-Side",
    price: 680000,
    image: "https://images.jumia.com.ng/0123457-large-default/polytron-504l-side-by-side.jpg",
    description: "Polytron 504L Side-by-Side Refrigerator with ice dispenser and LED lighting.",
    specifications: {
      "Capacity": "504 Liters",
      "Type": "Side-by-Side",
      "Features": "Ice Dispenser, LED Lighting, Multi Air Flow",
      "Energy Rating": "Energy Efficient",
      "Shelves": "Toughened Glass"
    },
    stock: 5,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  // Inverter & Battery
  {
    name: "Bluegate 3.5KVA 48V Inverter",
    brand: "Bluegate",
    category: "Inverter & Battery",
    subcategory: "Inverters",
    price: 285000,
    image: "https://images.jumia.com.ng/2345680-large-default/bluegate-3.5kva-inverter.jpg",
    description: "Bluegate 3.5KVA 48V Pure Sine Wave Inverter with LCD display and overload protection.",
    specifications: {
      "Capacity": "3.5KVA",
      "Voltage": "48V",
      "Type": "Pure Sine Wave",
      "Features": "LCD Display, Overload Protection, Short Circuit Protection",
      "Efficiency": "90%"
    },
    stock: 12,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Mercury 5KVA 48V Inverter",
    brand: "Mercury",
    category: "Inverter & Battery",
    subcategory: "Inverters",
    price: 385000,
    image: "https://images.jumia.com.ng/3456791-large-default/mercury-5kva-inverter.jpg",
    description: "Mercury 5KVA 48V Pure Sine Wave Inverter with automatic voltage regulation and battery management.",
    specifications: {
      "Capacity": "5KVA",
      "Voltage": "48V",
      "Type": "Pure Sine Wave",
      "Features": "AVR, Battery Management, LCD Display",
      "Efficiency": "92%"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Luminous 200Ah Tubular Battery",
    brand: "Luminous",
    category: "Inverter & Battery",
    subcategory: "Batteries",
    price: 145000,
    image: "https://images.jumia.com.ng/4567802-large-default/luminous-200ah-battery.jpg",
    description: "Luminous 200Ah Tubular Battery with deep cycle design and long life.",
    specifications: {
      "Capacity": "200Ah",
      "Voltage": "12V",
      "Type": "Tubular",
      "Features": "Deep Cycle, Low Maintenance, Long Life",
      "Warranty": "36 Months"
    },
    stock: 20,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Maco 200Ah Gel Battery",
    brand: "Maco",
    category: "Inverter & Battery",
    subcategory: "Batteries",
    price: 135000,
    image: "https://images.jumia.com.ng/5678913-large-default/maco-200ah-gel-battery.jpg",
    description: "Maco 200Ah Gel Battery with maintenance-free design and sealed construction.",
    specifications: {
      "Capacity": "200Ah",
      "Voltage": "12V",
      "Type": "Gel",
      "Features": "Maintenance Free, Sealed, Deep Cycle",
      "Warranty": "24 Months"
    },
    stock: 25,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Prag 1.2KVA 24V Inverter",
    brand: "Prag",
    category: "Inverter & Battery",
    subcategory: "Inverters",
    price: 95000,
    image: "https://images.jumia.com.ng/6789024-large-default/prag-1.2kva-inverter.jpg",
    description: "Prag 1.2KVA 24V Inverter with modified sine wave output and compact design.",
    specifications: {
      "Capacity": "1.2KVA",
      "Voltage": "24V",
      "Type": "Modified Sine Wave",
      "Features": "Compact Design, LED Display, Battery Protection",
      "Efficiency": "85%"
    },
    stock: 15,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  // Solar Panel
  {
    name: "Luminous 100W Solar Panel",
    brand: "Luminous",
    category: "Solar Panel",
    subcategory: "Solar Panels",
    price: 65000,
    image: "https://images.jumia.com.ng/7890135-large-default/luminous-100w-solar-panel.jpg",
    description: "Luminous 100W Polycrystalline Solar Panel with high efficiency and weather resistance.",
    specifications: {
      "Power": "100W",
      "Type": "Polycrystalline",
      "Voltage": "18V",
      "Features": "Weather Resistant, Anti-Reflective Glass",
      "Efficiency": "16%"
    },
    stock: 30,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Bluegate 150W Solar Panel",
    brand: "Bluegate",
    category: "Solar Panel",
    subcategory: "Solar Panels",
    price: 85000,
    image: "https://images.jumia.com.ng/8901246-large-default/bluegate-150w-solar-panel.jpg",
    description: "Bluegate 150W Monocrystalline Solar Panel with high efficiency output.",
    specifications: {
      "Power": "150W",
      "Type": "Monocrystalline",
      "Voltage": "18V",
      "Features": "High Efficiency, Anodized Aluminum Frame",
      "Efficiency": "18%"
    },
    stock: 25,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Canadian Solar 300W Solar Panel",
    brand: "Canadian Solar",
    category: "Solar Panel",
    subcategory: "Solar Panels",
    price: 165000,
    image: "https://images.jumia.com.ng/9012357-large-default/canadian-solar-300w.jpg",
    description: "Canadian Solar 300W Polycrystalline Solar Panel with PID resistance and low degradation.",
    specifications: {
      "Power": "300W",
      "Type": "Polycrystalline",
      "Voltage": "24V",
      "Features": "PID Resistant, Low Degradation, 25 Year Warranty",
      "Efficiency": "15.5%"
    },
    stock: 20,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Jinko Solar 400W Monocrystalline Panel",
    brand: "Jinko",
    category: "Solar Panel",
    subcategory: "Solar Panels",
    price: 220000,
    image: "https://images.jumia.com.ng/0123468-large-default/jinko-400w-solar-panel.jpg",
    description: "Jinko Solar 400W Monocrystalline Solar Panel with half-cell technology and high efficiency.",
    specifications: {
      "Power": "400W",
      "Type": "Monocrystalline",
      "Voltage": "24V",
      "Features": "Half-Cell Technology, High Efficiency, 25 Year Warranty",
      "Efficiency": "20.5%"
    },
    stock: 15,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Solar Charge Controller 30A",
    brand: "EP Solar",
    category: "Solar Panel",
    subcategory: "Charge Controllers",
    price: 35000,
    image: "https://images.jumia.com.ng/1234579-large-default/solar-charge-controller-30a.jpg",
    description: "EP Solar 30A PWM Solar Charge Controller with LCD display and load control.",
    specifications: {
      "Rating": "30A",
      "Type": "PWM",
      "Voltage": "12V/24V Auto",
      "Features": "LCD Display, Load Control, Battery Protection"
    },
    stock: 25,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  // Washing Machines
  {
    name: "Samsung 7kg Top Load Washing Machine",
    brand: "Samsung",
    category: "Washing Machines",
    subcategory: "Top Load",
    price: 185000,
    image: "https://images.jumia.com.ng/2345790-large-default/samsung-7kg-top-load.jpg",
    description: "Samsung 7kg Top Load Washing Machine with diamond drum and magic filter.",
    specifications: {
      "Capacity": "7kg",
      "Type": "Top Load",
      "Features": "Diamond Drum, Magic Filter, Auto Restart",
      "Programs": "6 Wash Programs",
      "Spin Speed": "700 RPM"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "LG 8kg Front Load Washing Machine",
    brand: "LG",
    category: "Washing Machines",
    subcategory: "Front Load",
    price: 285000,
    image: "https://images.jumia.com.ng/3456801-large-default/lg-8kg-front-load.jpg",
    description: "LG 8kg Front Load Washing Machine with Inverter Direct Drive and Steam technology.",
    specifications: {
      "Capacity": "8kg",
      "Type": "Front Load",
      "Features": "Inverter DD, Steam, Smart Diagnosis",
      "Programs": "10 Wash Programs",
      "Spin Speed": "1200 RPM"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Haier 7kg Twin Tub Washing Machine",
    brand: "Haier",
    category: "Washing Machines",
    subcategory: "Twin Tub",
    price: 95000,
    image: "https://images.jumia.com.ng/4567912-large-default/haier-7kg-twin-tub.jpg",
    description: "Haier 7kg Twin Tub Washing Machine with wash and spin dryer in one unit.",
    specifications: {
      "Capacity": "7kg Wash / 5kg Spin",
      "Type": "Twin Tub",
      "Features": "Wash & Spin, Compact Design, Water Level Control",
      "Programs": "Manual Control"
    },
    stock: 15,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Hisense 6.5kg Front Load Washer",
    brand: "Hisense",
    category: "Washing Machines",
    subcategory: "Front Load",
    price: 195000,
    image: "https://images.jumia.com.ng/5678023-large-default/hisense-6.5kg-front-load.jpg",
    description: "Hisense 6.5kg Front Load Washing Machine with inverter motor and child lock.",
    specifications: {
      "Capacity": "6.5kg",
      "Type": "Front Load",
      "Features": "Inverter Motor, Child Lock, Delay Start",
      "Programs": "8 Wash Programs",
      "Spin Speed": "1000 RPM"
    },
    stock: 12,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Scanfrost 10kg Top Load Washing Machine",
    brand: "Scanfrost",
    category: "Washing Machines",
    subcategory: "Top Load",
    price: 135000,
    image: "https://images.jumia.com.ng/6789134-large-default/scanfrost-10kg-top-load.jpg",
    description: "Scanfrost 10kg Top Load Washing Machine with soak function and air dry.",
    specifications: {
      "Capacity": "10kg",
      "Type": "Top Load",
      "Features": "Soak Function, Air Dry, Water Selector",
      "Programs": "4 Wash Programs",
      "Spin Speed": "700 RPM"
    },
    stock: 18,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  // Generators
  {
    name: "Sumec Firman 6.2KVA Generator",
    brand: "Sumec Firman",
    category: "Generators",
    subcategory: "Petrol Generators",
    price: 385000,
    image: "https://images.jumia.com.ng/7890245-large-default/sumec-firman-6.2kva.jpg",
    description: "Sumec Firman 6.2KVA Generator with electric start and fuel gauge.",
    specifications: {
      "Capacity": "6.2KVA",
      "Type": "Petrol",
      "Start": "Electric/Recoil",
      "Features": "Fuel Gauge, AVR, Low Oil Alert",
      "Fuel Tank": "15 Liters"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Honda 5.5KVA Generator",
    brand: "Honda",
    category: "Generators",
    subcategory: "Petrol Generators",
    price: 425000,
    image: "https://images.jumia.com.ng/8901356-large-default/honda-5.5kva-generator.jpg",
    description: "Honda 5.5KVA Generator with reliable performance and fuel efficiency.",
    specifications: {
      "Capacity": "5.5KVA",
      "Type": "Petrol",
      "Start": "Recoil",
      "Features": "Fuel Efficient, Low Noise, AVR",
      "Fuel Tank": "15 Liters"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Elepaq 4.8KVA Generator",
    brand: "Elepaq",
    category: "Generators",
    subcategory: "Petrol Generators",
    price: 245000,
    image: "https://images.jumia.com.ng/9012467-large-default/elepaq-4.8kva-generator.jpg",
    description: "Elepaq 4.8KVA Generator with electric start and key start.",
    specifications: {
      "Capacity": "4.8KVA",
      "Type": "Petrol",
      "Start": "Electric/Recoil",
      "Features": "AVR, Circuit Breaker, Low Oil Alert",
      "Fuel Tank": "15 Liters"
    },
    stock: 15,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Maxi 2.5KVA Generator",
    brand: "Maxi",
    category: "Generators",
    subcategory: "Petrol Generators",
    price: 95000,
    image: "https://images.jumia.com.ng/0123578-large-default/maxi-2.5kva-generator.jpg",
    description: "Maxi 2.5KVA Generator with compact design and fuel efficiency.",
    specifications: {
      "Capacity": "2.5KVA",
      "Type": "Petrol",
      "Start": "Recoil",
      "Features": "Fuel Efficient, Compact, Low Noise",
      "Fuel Tank": "6 Liters"
    },
    stock: 20,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Tiger 8.75KVA Generator",
    brand: "Tiger",
    category: "Generators",
    subcategory: "Diesel Generators",
    price: 685000,
    image: "https://images.jumia.com.ng/1234689-large-default/tiger-8.75kva-diesel.jpg",
    description: "Tiger 8.75KVA Diesel Generator with electric start and water cooling.",
    specifications: {
      "Capacity": "8.75KVA",
      "Type": "Diesel",
      "Start": "Electric",
      "Features": "Water Cooled, AVR, Fuel Injection",
      "Fuel Tank": "28 Liters"
    },
    stock: 6,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  // Computing
  {
    name: "HP 15.6-inch Laptop Intel Core i5",
    brand: "HP",
    category: "Computing",
    subcategory: "Laptops",
    price: 485000,
    image: "https://images.jumia.com.ng/2345791-large-default/hp-15.6-laptop-i5.jpg",
    description: "HP 15.6-inch Laptop with Intel Core i5, 8GB RAM, 512GB SSD, and Windows 11.",
    specifications: {
      "Processor": "Intel Core i5 12th Gen",
      "RAM": "8GB",
      "Storage": "512GB SSD",
      "Display": "15.6-inch FHD",
      "Graphics": "Intel UHD",
      "OS": "Windows 11"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Dell Inspiron 15 Intel Core i7",
    brand: "Dell",
    category: "Computing",
    subcategory: "Laptops",
    price: 585000,
    image: "https://images.jumia.com.ng/3456802-large-default/dell-inspiron-15-i7.jpg",
    description: "Dell Inspiron 15 with Intel Core i7, 16GB RAM, 1TB SSD, and dedicated graphics.",
    specifications: {
      "Processor": "Intel Core i7 12th Gen",
      "RAM": "16GB",
      "Storage": "1TB SSD",
      "Display": "15.6-inch FHD",
      "Graphics": "NVIDIA MX550 2GB",
      "OS": "Windows 11"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Lenovo IdeaPad 3 AMD Ryzen 5",
    brand: "Lenovo",
    category: "Computing",
    subcategory: "Laptops",
    price: 425000,
    image: "https://images.jumia.com.ng/4567913-large-default/lenovo-ideapad-3-ryzen5.jpg",
    description: "Lenovo IdeaPad 3 with AMD Ryzen 5, 8GB RAM, 512GB SSD, and narrow bezels.",
    specifications: {
      "Processor": "AMD Ryzen 5 5500U",
      "RAM": "8GB",
      "Storage": "512GB SSD",
      "Display": "15.6-inch FHD",
      "Graphics": "AMD Radeon Graphics",
      "OS": "Windows 11"
    },
    stock: 12,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Apple MacBook Air M2",
    brand: "Apple",
    category: "Computing",
    subcategory: "Laptops",
    price: 950000,
    image: "https://images.jumia.com.ng/5678024-large-default/macbook-air-m2.jpg",
    description: "Apple MacBook Air with M2 chip, 8GB RAM, 256GB SSD, and Liquid Retina display.",
    specifications: {
      "Processor": "Apple M2",
      "RAM": "8GB",
      "Storage": "256GB SSD",
      "Display": "13.6-inch Liquid Retina",
      "Graphics": "8-core GPU",
      "OS": "macOS"
    },
    stock: 6,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Asus Vivobook 15 Intel Core i3",
    brand: "Asus",
    category: "Computing",
    subcategory: "Laptops",
    price: 325000,
    image: "https://images.jumia.com.ng/6789135-large-default/asus-vivobook-15-i3.jpg",
    description: "Asus Vivobook 15 with Intel Core i3, 8GB RAM, 256GB SSD, and ergonomic design.",
    specifications: {
      "Processor": "Intel Core i3 12th Gen",
      "RAM": "8GB",
      "Storage": "256GB SSD",
      "Display": "15.6-inch FHD",
      "Graphics": "Intel UHD",
      "OS": "Windows 11"
    },
    stock: 15,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  // Gaming
  {
    name: "PlayStation 5 Console",
    brand: "Sony",
    category: "Gaming",
    subcategory: "Consoles",
    price: 580000,
    image: "https://images.jumia.com.ng/7890246-large-default/ps5-console.jpg",
    description: "Sony PlayStation 5 Console with 825GB SSD, 4K gaming, and DualSense controller.",
    specifications: {
      "Storage": "825GB SSD",
      "Resolution": "4K / 8K",
      "Controller": "DualSense",
      "Features": "Ray Tracing, 3D Audio, Haptic Feedback"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Xbox Series X 1TB",
    brand: "Microsoft",
    category: "Gaming",
    subcategory: "Consoles",
    price: 520000,
    image: "https://images.jumia.com.ng/8901357-large-default/xbox-series-x-1tb.jpg",
    description: "Microsoft Xbox Series X with 1TB SSD, 4K gaming, and Quick Resume.",
    specifications: {
      "Storage": "1TB SSD",
      "Resolution": "4K",
      "Controller": "Xbox Wireless",
      "Features": "Quick Resume, Game Pass Ready"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Nintendo Switch OLED",
    brand: "Nintendo",
    category: "Gaming",
    subcategory: "Consoles",
    price: 285000,
    image: "https://images.jumia.com.ng/9012468-large-default/nintendo-switch-oled.jpg",
    description: "Nintendo Switch OLED with 7-inch OLED screen, 64GB storage, and dock included.",
    specifications: {
      "Storage": "64GB",
      "Display": "7-inch OLED",
      "Features": "Handheld & Docked Mode, Joy-Con Controllers",
      "Battery": "Up to 9 hours"
    },
    stock: 12,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Asus ROG Strix G15 Gaming Laptop",
    brand: "Asus",
    category: "Gaming",
    subcategory: "Gaming Laptops",
    price: 950000,
    image: "https://images.jumia.com.ng/0123579-large-default/asus-rog-strix-g15.jpg",
    description: "Asus ROG Strix G15 with Ryzen 7, RTX 3060, 16GB RAM, and 144Hz display.",
    specifications: {
      "Processor": "AMD Ryzen 7 5800H",
      "RAM": "16GB",
      "Storage": "512GB SSD",
      "Display": "15.6-inch 144Hz",
      "Graphics": "NVIDIA RTX 3060 6GB",
      "OS": "Windows 11"
    },
    stock: 6,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Logitech G502 HERO Gaming Mouse",
    brand: "Logitech",
    category: "Gaming",
    subcategory: "Accessories",
    price: 35000,
    image: "https://images.jumia.com.ng/1234680-large-default/logitech-g502-hero.jpg",
    description: "Logitech G502 HERO Gaming Mouse with 25,600 DPI sensor and 11 programmable buttons.",
    specifications: {
      "Sensor": "HERO 25,600 DPI",
      "Buttons": "11 Programmable",
      "Features": "RGB Lighting, Adjustable Weights",
      "Connection": "Wired USB"
    },
    stock: 25,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  // Kitchen Appliances
  {
    name: "Binatone Microwave Oven 20L",
    brand: "Binatone",
    category: "Kitchen Appliances",
    subcategory: "Microwave Ovens",
    price: 65000,
    image: "https://images.jumia.com.ng/2345792-large-default/binatone-microwave-20l.jpg",
    description: "Binatone 20L Microwave Oven with digital controls and multiple cooking modes.",
    specifications: {
      "Capacity": "20 Liters",
      "Type": "Microwave",
      "Features": "Digital Controls, Defrost, Timer",
      "Power": "700W"
    },
    stock: 15,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Qasa 2-Slice Toaster",
    brand: "Qasa",
    category: "Kitchen Appliances",
    subcategory: "Toasters",
    price: 15000,
    image: "https://images.jumia.com.ng/3456803-large-default/qasa-2-slice-toaster.jpg",
    description: "Qasa 2-Slice Toaster with browning control and cancel function.",
    specifications: {
      "Capacity": "2 Slices",
      "Features": "Browning Control, Cancel, Reheat",
      "Power": "800W"
    },
    stock: 20,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Saisho Electric Kettle 1.8L",
    brand: "Saisho",
    category: "Kitchen Appliances",
    subcategory: "Electric Kettles",
    price: 12000,
    image: "https://images.jumia.com.ng/4567914-large-default/saisho-kettle-1.8l.jpg",
    description: "Saisho 1.8L Electric Kettle with auto shut-off and boil dry protection.",
    specifications: {
      "Capacity": "1.8 Liters",
      "Features": "Auto Shut-Off, Boil Dry Protection, LED Indicator",
      "Power": "1500W"
    },
    stock: 25,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Scanfrost Gas Cooker 4 Burner",
    brand: "Scanfrost",
    category: "Kitchen Appliances",
    subcategory: "Gas Cookers",
    price: 145000,
    image: "https://images.jumia.com.ng/5678025-large-default/scanfrost-gas-cooker-4burner.jpg",
    description: "Scanfrost 4 Burner Gas Cooker with oven and auto ignition.",
    specifications: {
      "Burners": "4",
      "Features": "Oven, Auto Ignition, Gas Control",
      "Type": "Table Top"
    },
    stock: 12,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Philips Food Processor 750W",
    brand: "Philips",
    category: "Kitchen Appliances",
    subcategory: "Food Processors",
    price: 45000,
    image: "https://images.jumia.com.ng/6789136-large-default/philips-food-processor-750w.jpg",
    description: "Philips Food Processor 750W with multiple attachments and stainless steel blades.",
    specifications: {
      "Power": "750W",
      "Features": "Multiple Attachments, Stainless Steel Blades, 2 Speeds",
      "Capacity": "2.1 Liters"
    },
    stock: 18,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  // Audio & Accessories
  {
    name: "JBL Tune 760NC Wireless Headphones",
    brand: "JBL",
    category: "Audio & Accessories",
    subcategory: "Headphones",
    price: 45000,
    image: "https://images.jumia.com.ng/7890247-large-default/jbl-tune-760nc.jpg",
    description: "JBL Tune 760NC Wireless Headphones with active noise cancellation and 40-hour battery.",
    specifications: {
      "Type": "Over-Ear Wireless",
      "Features": "ANC, 40hr Battery, Multipoint Connection",
      "Battery": "40 Hours",
      "Connectivity": "Bluetooth 5.2"
    },
    stock: 20,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Sony WH-1000XM5 Headphones",
    brand: "Sony",
    category: "Audio & Accessories",
    subcategory: "Headphones",
    price: 145000,
    image: "https://images.jumia.com.ng/8901358-large-default/sony-wh-1000xm5.jpg",
    description: "Sony WH-1000XM5 Wireless Headphones with industry-leading noise cancellation.",
    specifications: {
      "Type": "Over-Ear Wireless",
      "Features": "ANC, 30hr Battery, Speak-to-Chat",
      "Battery": "30 Hours",
      "Connectivity": "Bluetooth 5.2, LDAC"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "JBL Flip 6 Portable Bluetooth Speaker",
    brand: "JBL",
    category: "Audio & Accessories",
    subcategory: "Speakers",
    price: 55000,
    image: "https://images.jumia.com.ng/9012469-large-default/jbl-flip-6.jpg",
    description: "JBL Flip 6 Portable Bluetooth Speaker with waterproof design and 12-hour battery.",
    specifications: {
      "Type": "Portable Bluetooth",
      "Features": "Waterproof, 12hr Battery, PartyBoost",
      "Battery": "12 Hours",
      "Output": "30W"
    },
    stock: 25,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Anker Soundcore Motion+ Speaker",
    brand: "Anker",
    category: "Audio & Accessories",
    subcategory: "Speakers",
    price: 35000,
    image: "https://images.jumia.com.ng/0123580-large-default/anker-soundcore-motion-plus.jpg",
    description: "Anker Soundcore Motion+ with Hi-Res Audio and IPX7 waterproof rating.",
    specifications: {
      "Type": "Portable Bluetooth",
      "Features": "Hi-Res Audio, IPX7 Waterproof, 13hr Battery",
      "Battery": "13 Hours",
      "Output": "20W"
    },
    stock: 30,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  {
    name: "Samsung 32GB MicroSD Card",
    brand: "Samsung",
    category: "Audio & Accessories",
    subcategory: "Memory Cards",
    price: 8500,
    image: "https://images.jumia.com.ng/1234681-large-default/samsung-32gb-microsd.jpg",
    description: "Samsung 32GB MicroSD Card with UHS-1 and Class 10 speed rating.",
    specifications: {
      "Capacity": "32GB",
      "Speed": "UHS-1, Class 10",
      "Features": "Waterproof, Temperature Proof, X-Ray Proof"
    },
    stock: 50,
    inStock: true,
    purchasingMethod: "direct_checkout"
  },
  // Power Stations
  {
    name: "EcoFlow Delta 2 Portable Power Station",
    brand: "EcoFlow",
    category: "Power Stations",
    subcategory: "Portable Power Stations",
    price: 485000,
    image: "https://images.jumia.com.ng/2345793-large-default/ecoflow-delta-2.jpg",
    description: "EcoFlow Delta 2 Portable Power Station with 1024Wh capacity and fast charging.",
    specifications: {
      "Capacity": "1024Wh",
      "Output": "1800W (Surge 2700W)",
      "Features": "Fast Charging, X-Boost, App Control",
      "Battery": "LiFePO4"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Jackery Explorer 500 Portable Power Station",
    brand: "Jackery",
    category: "Power Stations",
    subcategory: "Portable Power Stations",
    price: 385000,
    image: "https://images.jumia.com.ng/3456804-large-default/jackery-explorer-500.jpg",
    description: "Jackery Explorer 500 with 518Wh capacity and multiple output ports.",
    specifications: {
      "Capacity": "518Wh",
      "Output": "500W (Surge 1000W)",
      "Features": "Solar Ready, LCD Display, LED Light",
      "Battery": "Li-ion NMC"
    },
    stock: 10,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Bluetti AC50S Portable Power Station",
    brand: "Bluetti",
    category: "Power Stations",
    subcategory: "Portable Power Stations",
    price: 285000,
    image: "https://images.jumia.com.ng/4567915-large-default/bluetti-ac50s.jpg",
    description: "Bluetti AC50S with 500Wh capacity and wireless charging pad.",
    specifications: {
      "Capacity": "500Wh",
      "Output": "300W (Surge 600W)",
      "Features": "Wireless Charging, LCD Display, Solar Ready",
      "Battery": "LiFePO4"
    },
    stock: 12,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Goal Zero Yeti 500X Power Station",
    brand: "Goal Zero",
    category: "Power Stations",
    subcategory: "Portable Power Stations",
    price: 425000,
    image: "https://images.jumia.com.ng/5678026-large-default/goal-zero-yeti-500x.jpg",
    description: "Goal Zero Yeti 500X with 505Wh capacity and multiple AC outputs.",
    specifications: {
      "Capacity": "505Wh",
      "Output": "300W (Surge 600W)",
      "Features": "Multiple AC Outputs, LCD Display, Solar Ready",
      "Battery": "Li-ion NMC"
    },
    stock: 6,
    inStock: true,
    purchasingMethod: "price_confirmation"
  },
  {
    name: "Anker 757 PowerHouse Portable Power Station",
    brand: "Anker",
    category: "Power Stations",
    subcategory: "Portable Power Stations",
    price: 585000,
    image: "https://images.jumia.com.ng/6789137-large-default/anker-757-powerhouse.jpg",
    description: "Anker 757 PowerHouse with 1229Wh capacity and 10-year battery life.",
    specifications: {
      "Capacity": "1229Wh",
      "Output": "1500W (Surge 2400W)",
      "Features": "10-Year Battery, GaNPrime, Solar Ready",
      "Battery": "LiFePO4"
    },
    stock: 8,
    inStock: true,
    purchasingMethod: "price_confirmation"
  }
];

export default async function handler(req, res) {
  // Verify authentication
  const session = await getServerSession(req, res, authOptions);
  if (!session || !session.user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Verify admin role
  if (!isAdminEmail(session.user.email)) {
    return res.status(403).json({ error: "Forbidden - Admin access required" });
  }

  if (req.method === "POST") {
    try {
      const results = [];
      const errors = [];

      for (const product of sampleProducts) {
        try {
          const created = await createProduct(product);
          results.push({ success: true, product: created.name });
        } catch (error) {
          errors.push({ product: product.name, error: error.message });
        }
      }

      return res.status(200).json({
        success: true,
        created: results.length,
        failed: errors.length,
        results,
        errors
      });
    } catch (error) {
      console.error("Error seeding sample products:", error);
      return res.status(500).json({ error: "Failed to seed sample products" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
