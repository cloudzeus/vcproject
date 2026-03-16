import { prisma } from "../lib/db";
import bcrypt from "bcryptjs";
import { Decimal } from "@prisma/client/runtime/library";

const ADMIN_EMAIL = "gkozyris@i4ria.com";
const ADMIN_PASSWORD = "1f1femsk";

async function main() {
  // ── Admin user ──
  let admin = await prisma.user.findUnique({ where: { email: ADMIN_EMAIL } });
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        email: ADMIN_EMAIL,
        name: "George Kozyris",
        password: await bcrypt.hash(ADMIN_PASSWORD, 12),
        role: "admin",
        country: "Greece",
      },
    });
    console.log("Created admin user:", ADMIN_EMAIL);
  } else {
    console.log("Admin user exists:", ADMIN_EMAIL);
  }

  // ── Departments ──
  const deptSales = await prisma.department.upsert({
    where: { id: "dept-sales" },
    update: {},
    create: { id: "dept-sales", name: "Sales", description: "Πωλήσεις ναυτιλιακού εξοπλισμού" },
  });
  const deptTech = await prisma.department.upsert({
    where: { id: "dept-tech" },
    update: {},
    create: { id: "dept-tech", name: "Technical", description: "Τεχνικό τμήμα - εγκαταστάσεις & service" },
  });
  const deptAdmin = await prisma.department.upsert({
    where: { id: "dept-admin" },
    update: {},
    create: { id: "dept-admin", name: "Administration", description: "Διοίκηση" },
  });
  console.log("Departments seeded");

  // ── Extra users ──
  const users = [
    { email: "nikos@vcproject.gr", name: "Νίκος Παπαδόπουλος", dept: deptSales.id },
    { email: "maria@vcproject.gr", name: "Μαρία Αντωνίου", dept: deptTech.id },
    { email: "kostas@vcproject.gr", name: "Κώστας Δημητρίου", dept: deptSales.id },
    { email: "elena@vcproject.gr", name: "Ελένα Βασιλείου", dept: deptAdmin.id },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        name: u.name,
        password: await bcrypt.hash("password123", 12),
        role: "user",
        departmentId: u.dept,
        country: "Greece",
        city: "Πειραιάς",
      },
    });
  }
  console.log("Users seeded");

  // ── Product Categories ──
  const categories = [
    { id: "cat-nav", name: "Ναυσιπλοΐα", order: 0 },
    { id: "cat-comm", name: "Επικοινωνίες", order: 1 },
    { id: "cat-safety", name: "Ασφάλεια & Σωστικά", order: 2 },
    { id: "cat-elec", name: "Ηλεκτρονικά Πλοίου", order: 3 },
    { id: "cat-engine", name: "Μηχανολογικός Εξοπλισμός", order: 4 },
    { id: "cat-deck", name: "Εξοπλισμός Καταστρώματος", order: 5 },
    { id: "cat-electrical", name: "Ηλεκτρολογικά", order: 6 },
    { id: "cat-services", name: "Υπηρεσίες", order: 7 },
  ];
  for (const c of categories) {
    await prisma.productCategory.upsert({
      where: { id: c.id },
      update: {},
      create: c,
    });
  }
  console.log("Categories seeded");

  // ── Brands ──
  const brands = [
    { id: "brand-furuno", name: "Furuno" },
    { id: "brand-garmin", name: "Garmin" },
    { id: "brand-raymarine", name: "Raymarine" },
    { id: "brand-simrad", name: "Simrad" },
    { id: "brand-icom", name: "Icom" },
    { id: "brand-sailor", name: "Sailor (Cobham)" },
    { id: "brand-jrc", name: "JRC" },
    { id: "brand-hummingbird", name: "Humminbird" },
    { id: "brand-victron", name: "Victron Energy" },
    { id: "brand-lewmar", name: "Lewmar" },
    { id: "brand-maxwell", name: "Maxwell" },
  ];
  for (const b of brands) {
    await prisma.brand.upsert({
      where: { id: b.id },
      update: {},
      create: b,
    });
  }
  console.log("Brands seeded");

  // ── Products ──
  const products = [
    // Navigation
    { id: "p-gps1", name: "Furuno GP-39 GPS Navigator", code: "FUR-GP39", slug: "furuno-gp39", erpCode: "NAV001", manufactureCode: "GP-39", price: "890.00", categoryId: "cat-nav", brandId: "brand-furuno", description: "Ναυτικός GPS δέκτης με ενσωματωμένη κεραία, οθόνη 4.2\" LCD. Ιδανικός για επαγγελματικά σκάφη." },
    { id: "p-chart1", name: "Garmin GPSMAP 1243xsv Chartplotter", code: "GAR-1243", slug: "garmin-gpsmap-1243xsv", erpCode: "NAV002", manufactureCode: "010-02366-02", price: "2450.00", categoryId: "cat-nav", brandId: "brand-garmin", description: "Chartplotter 12\" με ενσωματωμένο sonar, CHIRP ClearVü και SideVü." },
    { id: "p-radar1", name: "Furuno DRS4D-NXT Radar", code: "FUR-DRS4D", slug: "furuno-drs4d-nxt", erpCode: "NAV003", manufactureCode: "DRS4D-NXT", price: "3200.00", categoryId: "cat-nav", brandId: "brand-furuno", description: "Ραντάρ NXT σειράς με Doppler τεχνολογία, ανίχνευση στόχων και target analyzer." },
    { id: "p-autopilot1", name: "Raymarine Evolution EV-200 Autopilot", code: "RAY-EV200", slug: "raymarine-ev200", erpCode: "NAV004", manufactureCode: "T70156", price: "1850.00", categoryId: "cat-nav", brandId: "brand-raymarine", description: "Αυτόματος πιλότος με AI τεχνολογία EV sensor core, για σκάφη έως 15m." },
    { id: "p-sounder1", name: "Simrad S5100 Sounder Module", code: "SIM-S5100", slug: "simrad-s5100", erpCode: "NAV005", manufactureCode: "000-13260-001", price: "4100.00", categoryId: "cat-nav", brandId: "brand-simrad", description: "High-performance CHIRP sounder module με 3 κανάλια, για επαγγελματική αλιεία." },

    // Communications
    { id: "p-vhf1", name: "Icom IC-M510 VHF Marine Radio", code: "ICM-M510", slug: "icom-m510", erpCode: "COM001", manufactureCode: "IC-M510", price: "420.00", categoryId: "cat-comm", brandId: "brand-icom", description: "VHF θαλάσσιος πομποδέκτης με AIS receiver, DSC, οθόνη αφής 2.3\"." },
    { id: "p-vhf2", name: "Sailor 6222 VHF DSC", code: "SAI-6222", slug: "sailor-6222", erpCode: "COM002", manufactureCode: "406222A", price: "1650.00", categoryId: "cat-comm", brandId: "brand-sailor", description: "Επαγγελματικός VHF DSC Class A για εμπορικά πλοία, GMDSS approved." },
    { id: "p-ais1", name: "Garmin AIS 800 Transceiver", code: "GAR-AIS800", slug: "garmin-ais800", erpCode: "COM003", manufactureCode: "010-02087-00", price: "780.00", categoryId: "cat-comm", brandId: "brand-garmin", description: "AIS Class B+ transceiver, 5W TX, NMEA 2000 & 0183 connectivity." },
    { id: "p-satphone1", name: "Sailor 6110 Mini-C GMDSS", code: "SAI-6110", slug: "sailor-6110-gmdss", erpCode: "COM004", manufactureCode: "406110A", price: "5800.00", categoryId: "cat-comm", brandId: "brand-sailor", description: "Δορυφορικό τερματικό Inmarsat Mini-C για GMDSS, SSAS και LRIT." },

    // Safety
    { id: "p-epirb1", name: "JRC JQE-103 EPIRB", code: "JRC-JQE103", slug: "jrc-jqe103-epirb", erpCode: "SAF001", manufactureCode: "JQE-103", price: "890.00", categoryId: "cat-safety", brandId: "brand-jrc", description: "Αυτόματο EPIRB 406MHz με ενσωματωμένο GPS, αδιάβροχο, SOLAS εγκεκριμένο." },
    { id: "p-sart1", name: "JRC JQX-30A AIS-SART", code: "JRC-JQX30A", slug: "jrc-jqx30a-sart", erpCode: "SAF002", manufactureCode: "JQX-30A", price: "650.00", categoryId: "cat-safety", brandId: "brand-jrc", description: "AIS Search and Rescue Transponder, SOLAS compliant, 96h battery life." },

    // Electronics
    { id: "p-inverter1", name: "Victron MultiPlus-II 3000VA Inverter/Charger", code: "VIC-MP2-3K", slug: "victron-multiplus-ii-3000", erpCode: "ELC001", manufactureCode: "PMP482305010", price: "1450.00", categoryId: "cat-elec", brandId: "brand-victron", description: "Inverter/charger 3000VA, 24V, ενσωματωμένος μεταγωγέας ρεύματος, PowerAssist." },
    { id: "p-battery1", name: "Victron Lithium SuperPack 200Ah", code: "VIC-LI200", slug: "victron-lithium-200ah", erpCode: "ELC002", manufactureCode: "BAT524120610", price: "2100.00", categoryId: "cat-elec", brandId: "brand-victron", description: "Μπαταρία LiFePO4 12.8V 200Ah με ενσωματωμένο BMS, ιδανική για θαλάσσιες εφαρμογές." },

    // Deck
    { id: "p-windlass1", name: "Lewmar V5 Vertical Windlass", code: "LEW-V5", slug: "lewmar-v5-windlass", erpCode: "DEC001", manufactureCode: "6657411967", price: "3200.00", categoryId: "cat-deck", brandId: "brand-lewmar", description: "Κάθετο βίντσι αγκυροβολίας 12V, 1500W, για αλυσίδα 10mm, σκάφη 12-18m." },
    { id: "p-winch1", name: "Lewmar 50ST Self-Tailing Winch", code: "LEW-50ST", slug: "lewmar-50st-winch", erpCode: "DEC002", manufactureCode: "49050071", price: "1650.00", categoryId: "cat-deck", brandId: "brand-lewmar", description: "Self-tailing βίντσι 2-speed, ανοξείδωτο, gear ratio 1:53 power speed." },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        name: p.name,
        code: p.code,
        slug: p.slug,
        erpCode: p.erpCode,
        manufactureCode: p.manufactureCode,
        price: new Decimal(p.price),
        categoryId: p.categoryId,
        brandId: p.brandId,
        description: p.description,
        isService: false,
      },
    });
  }
  console.log("Products seeded:", products.length);

  // ── Services ──
  const services = [
    { id: "s-install-radar", name: "Εγκατάσταση Radar", code: "SRV-RAD", slug: "install-radar", price: "800.00", categoryId: "cat-services", description: "Πλήρης εγκατάσταση ραντάρ σε σκάφος, συμπεριλαμβανομένης καλωδίωσης, βάσης στήριξης και ρύθμισης." },
    { id: "s-install-gps", name: "Εγκατάσταση GPS/Chartplotter", code: "SRV-GPS", slug: "install-gps", price: "450.00", categoryId: "cat-services", description: "Εγκατάσταση chartplotter, σύνδεση NMEA 2000 δικτύου, ρύθμιση και δοκιμή." },
    { id: "s-install-vhf", name: "Εγκατάσταση VHF & Κεραίας", code: "SRV-VHF", slug: "install-vhf", price: "350.00", categoryId: "cat-services", description: "Εγκατάσταση VHF πομποδέκτη, κεραίας και καλωδίωσης. Δοκιμή εμβέλειας." },
    { id: "s-install-autopilot", name: "Εγκατάσταση Αυτόματου Πιλότου", code: "SRV-AP", slug: "install-autopilot", price: "1200.00", categoryId: "cat-services", description: "Εγκατάσταση autopilot system, πηδαλίου, κεντρικής μονάδας, ρύθμιση sea trial." },
    { id: "s-annual-survey", name: "Ετήσιος Έλεγχος Ηλεκτρονικών", code: "SRV-ANN", slug: "annual-electronics-survey", price: "600.00", categoryId: "cat-services", description: "Ετήσιος έλεγχος και συντήρηση όλων των ηλεκτρονικών συστημάτων πλοίου." },
    { id: "s-gmdss-survey", name: "GMDSS Annual Survey", code: "SRV-GMDSS", slug: "gmdss-annual-survey", price: "950.00", categoryId: "cat-services", description: "Ετήσια επιθεώρηση GMDSS εξοπλισμού σύμφωνα με SOLAS κανονισμούς." },
    { id: "s-network-setup", name: "Εγκατάσταση NMEA 2000 Δικτύου", code: "SRV-NET", slug: "nmea2000-network-setup", price: "700.00", categoryId: "cat-services", description: "Σχεδιασμός και εγκατάσταση NMEA 2000 backbone, T-connectors, terminators." },
    { id: "s-electrical", name: "Ηλεκτρολογικός Έλεγχος Σκάφους", code: "SRV-ELEC", slug: "electrical-survey", price: "500.00", categoryId: "cat-services", description: "Πλήρης ηλεκτρολογικός έλεγχος σκάφους, μέτρηση μόνωσης, θερμογραφία." },
    { id: "s-repair", name: "Επισκευή Ηλεκτρονικού Εξοπλισμού", code: "SRV-REP", slug: "electronics-repair", price: "120.00", categoryId: "cat-services", description: "Διάγνωση βλάβης και επισκευή ναυτιλιακού ηλεκτρονικού εξοπλισμού. Τιμή ανά ώρα." },
    { id: "s-battery-install", name: "Εγκατάσταση Συστήματος Μπαταριών", code: "SRV-BAT", slug: "battery-system-install", price: "850.00", categoryId: "cat-services", description: "Εγκατάσταση lithium ή μολύβδου μπαταριών, inverter/charger, παρακολούθηση." },
  ];

  for (const s of services) {
    await prisma.product.upsert({
      where: { id: s.id },
      update: {},
      create: {
        id: s.id,
        name: s.name,
        code: s.code,
        slug: s.slug,
        price: new Decimal(s.price),
        categoryId: s.categoryId,
        description: s.description,
        isService: true,
      },
    });
  }
  console.log("Services seeded:", services.length);

  // ── Contacts (Customers & Suppliers) ──
  const contacts = [
    { id: "c-seaways", name: "Seaways Maritime S.A.", afm: "094567890", phone01: "+30 210 4567890", email: "info@seaways.gr", address: "Ακτή Μιαούλη 55", city: "Πειραιάς", country: "Greece", isCustomer: true, isSupplier: false },
    { id: "c-aegean", name: "Aegean Yachts Ltd", afm: "094567891", phone01: "+30 210 4567891", phone02: "+30 6974567891", email: "sales@aegeanyachts.gr", address: "Λεωφ. Ποσειδώνος 42", city: "Άλιμος", country: "Greece", isCustomer: true, isSupplier: false },
    { id: "c-naftiki", name: "Ναυτική Τεχνική Ε.Π.Ε.", afm: "094567892", phone01: "+30 210 4567892", email: "info@naftiki-tech.gr", address: "Ηρώων Πολυτεχνείου 18", city: "Πειραιάς", country: "Greece", isCustomer: true, isSupplier: true },
    { id: "c-marine-sol", name: "Marine Solutions Greece", afm: "094567893", phone01: "+30 210 4567893", email: "orders@marinesol.gr", address: "Κολοκοτρώνη 12", city: "Πειραιάς", country: "Greece", isCustomer: true, isSupplier: false },
    { id: "c-hellas-ship", name: "Hellas Shipping Co.", afm: "094567894", phone01: "+30 210 4567894", phone02: "+30 210 4567895", email: "ops@hellasshipping.gr", address: "Φίλωνος 9", city: "Πειραιάς", country: "Greece", isCustomer: true, isSupplier: false },
    { id: "c-furuno-eu", name: "Furuno Europe B.V.", afm: "NL0012345", phone01: "+31 10 281 8888", email: "sales@furuno.eu", address: "Ridderkerk", city: "Rotterdam", country: "Netherlands", isCustomer: false, isSupplier: true },
    { id: "c-garmin-eu", name: "Garmin Europe Ltd", afm: "GB0012345", phone01: "+44 23 8052 4000", email: "marine@garmin.com", address: "Liberty House", city: "Southampton", country: "United Kingdom", isCustomer: false, isSupplier: true },
    { id: "c-icom-eu", name: "Icom Europe GmbH", afm: "DE0012345", phone01: "+49 2154 9268 0", email: "info@icomeurope.com", address: "Himmelgeister Str.", city: "Düsseldorf", country: "Germany", isCustomer: false, isSupplier: true },
    { id: "c-victron", name: "Victron Energy B.V.", afm: "NL0012346", phone01: "+31 36 535 9700", email: "sales@victronenergy.com", address: "De Paal 35", city: "Almere", country: "Netherlands", isCustomer: false, isSupplier: true },
    { id: "c-lewmar", name: "Lewmar Ltd", afm: "GB0012346", phone01: "+44 145 291 5221", email: "info@lewmar.com", address: "Southmoor Lane", city: "Havant", country: "United Kingdom", isCustomer: false, isSupplier: true },
  ];

  for (const c of contacts) {
    await prisma.contact.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id,
        name: c.name,
        afm: c.afm,
        phone01: c.phone01,
        phone02: (c as Record<string, unknown>).phone02 as string | undefined,
        email: c.email,
        address: c.address,
        city: c.city,
        country: c.country,
        isCustomer: c.isCustomer,
        isSupplier: c.isSupplier,
      },
    });
  }
  console.log("Contacts seeded:", contacts.length);

  // ── Customer Products (with serial numbers & warranties) ──
  const customerProducts = [
    { contactId: "c-seaways", productId: "p-gps1", serialNumber: "GP39-2024-001542", warrantyExpires: new Date("2026-06-15") },
    { contactId: "c-seaways", productId: "p-radar1", serialNumber: "DRS4D-2024-008871", warrantyExpires: new Date("2026-06-15") },
    { contactId: "c-seaways", productId: "p-vhf1", serialNumber: "M510-2024-112233", warrantyExpires: new Date("2026-03-20") },
    { contactId: "c-aegean", productId: "p-chart1", serialNumber: "1243XSV-2024-55102", warrantyExpires: new Date("2027-01-10") },
    { contactId: "c-aegean", productId: "p-autopilot1", serialNumber: "EV200-2024-78432", warrantyExpires: new Date("2027-01-10") },
    { contactId: "c-aegean", productId: "p-inverter1", serialNumber: "MP2-3K-2024-44210", warrantyExpires: new Date("2029-01-10") },
    { contactId: "c-naftiki", productId: "p-vhf2", serialNumber: "SAI6222-2023-00482", warrantyExpires: new Date("2025-11-30") },
    { contactId: "c-naftiki", productId: "p-satphone1", serialNumber: "SAI6110-2023-01293", warrantyExpires: new Date("2025-11-30") },
    { contactId: "c-naftiki", productId: "p-epirb1", serialNumber: "JQE103-2024-33210", warrantyExpires: new Date("2026-08-22") },
    { contactId: "c-marine-sol", productId: "p-chart1", serialNumber: "1243XSV-2025-60421", warrantyExpires: new Date("2028-02-15") },
    { contactId: "c-marine-sol", productId: "p-windlass1", serialNumber: "LEWV5-2025-11023", warrantyExpires: new Date("2028-02-15") },
    { contactId: "c-hellas-ship", productId: "p-radar1", serialNumber: "DRS4D-2023-005210", warrantyExpires: new Date("2025-04-01") },
    { contactId: "c-hellas-ship", productId: "p-sounder1", serialNumber: "S5100-2023-22019", warrantyExpires: new Date("2025-04-01") },
    { contactId: "c-hellas-ship", productId: "p-ais1", serialNumber: "AIS800-2024-88120", warrantyExpires: new Date("2026-09-18") },
  ];

  for (const cp of customerProducts) {
    await prisma.customerProduct.create({ data: cp });
  }
  console.log("Customer products seeded:", customerProducts.length);

  // ── Projects ──
  const nikos = await prisma.user.findUnique({ where: { email: "nikos@vcproject.gr" } });
  const maria = await prisma.user.findUnique({ where: { email: "maria@vcproject.gr" } });
  const kostas = await prisma.user.findUnique({ where: { email: "kostas@vcproject.gr" } });

  const projects = [
    {
      id: "proj-seaways-nav",
      name: "Seaways M/V Poseidon — Navigation Upgrade",
      description: "Πλήρης αναβάθμιση ναυτιλιακών ηλεκτρονικών σε M/V Poseidon. Εγκατάσταση radar, GPS, autopilot και NMEA 2000 δικτύου.",
      startDate: new Date("2026-02-01"),
      endDate: new Date("2026-04-30"),
      status: "in_progress",
      completion: 40,
      address: "Ακτή Ξαβερίου, Λιμάνι Πειραιά",
      zip: "18510",
      city: "Πειραιάς",
      country: "Greece",
      lat: 37.9475,
      lng: 23.6375,
      customerId: "c-seaways",
      assignedToId: maria?.id,
      assigneeId: nikos?.id,
    },
    {
      id: "proj-aegean-elec",
      name: "Aegean Yachts S/Y Artemis — Electrical System",
      description: "Εγκατάσταση συστήματος μπαταριών lithium, inverter/charger Victron και ηλεκτρολογικός έλεγχος σε S/Y Artemis 52ft.",
      startDate: new Date("2026-03-01"),
      endDate: new Date("2026-05-15"),
      status: "started",
      completion: 15,
      address: "Μαρίνα Αλίμου, Θέση D-42",
      zip: "17455",
      city: "Άλιμος",
      country: "Greece",
      lat: 37.9085,
      lng: 23.7095,
      customerId: "c-aegean",
      assignedToId: maria?.id,
      assigneeId: kostas?.id,
    },
    {
      id: "proj-naftiki-gmdss",
      name: "Ναυτική Τεχνική — GMDSS Survey & Upgrade",
      description: "Ετήσια επιθεώρηση GMDSS, αντικατάσταση EPIRB, εγκατάσταση νέου Sailor VHF DSC και δορυφορικού τερματικού.",
      startDate: new Date("2026-01-15"),
      endDate: new Date("2026-02-28"),
      status: "completed",
      completion: 100,
      address: "Νεώριο Σύρου",
      zip: "84100",
      city: "Ερμούπολη",
      country: "Greece",
      lat: 37.4467,
      lng: 24.9414,
      customerId: "c-naftiki",
      assignedToId: nikos?.id,
      assigneeId: maria?.id,
    },
    {
      id: "proj-hellas-sonar",
      name: "Hellas Shipping — Fish Finder & Sounder Install",
      description: "Εγκατάσταση Simrad S5100 sounder module και Garmin chartplotter σε αλιευτικό σκάφος.",
      startDate: new Date("2026-03-10"),
      endDate: new Date("2026-04-10"),
      status: "assigned",
      completion: 0,
      address: "Αλιευτικό Καταφύγιο Μικρολίμανο",
      zip: "18533",
      city: "Πειραιάς",
      country: "Greece",
      lat: 37.9345,
      lng: 23.6555,
      customerId: "c-hellas-ship",
      assignedToId: kostas?.id,
      assigneeId: nikos?.id,
    },
    {
      id: "proj-marine-deck",
      name: "Marine Solutions — Deck Equipment Refit",
      description: "Αντικατάσταση windlass, εγκατάσταση νέων winches Lewmar και αναβάθμιση εξοπλισμού καταστρώματος.",
      startDate: new Date("2026-04-01"),
      endDate: new Date("2026-06-30"),
      status: "assigned",
      completion: 0,
      address: "Μαρίνα Ζέας",
      zip: "18536",
      city: "Πειραιάς",
      country: "Greece",
      lat: 37.9390,
      lng: 23.6510,
      customerId: "c-marine-sol",
      assignedToId: maria?.id,
      assigneeId: kostas?.id,
    },
  ];

  for (const p of projects) {
    await prisma.project.upsert({
      where: { id: p.id },
      update: {},
      create: p,
    });
  }
  console.log("Projects seeded:", projects.length);

  // ── Project Items (products & services per project) ──
  const projectItems = [
    // Seaways Nav Upgrade
    { projectId: "proj-seaways-nav", productId: "p-radar1", quantity: 1, note: "Κύρια γέφυρα" },
    { projectId: "proj-seaways-nav", productId: "p-gps1", quantity: 2, note: "Γέφυρα + εφεδρικό" },
    { projectId: "proj-seaways-nav", productId: "p-autopilot1", quantity: 1 },
    { projectId: "proj-seaways-nav", productId: "p-vhf1", quantity: 1 },
    { projectId: "proj-seaways-nav", productId: "s-install-radar", quantity: 1 },
    { projectId: "proj-seaways-nav", productId: "s-install-gps", quantity: 2 },
    { projectId: "proj-seaways-nav", productId: "s-install-autopilot", quantity: 1 },
    { projectId: "proj-seaways-nav", productId: "s-network-setup", quantity: 1 },
    // Aegean Electrical
    { projectId: "proj-aegean-elec", productId: "p-inverter1", quantity: 1 },
    { projectId: "proj-aegean-elec", productId: "p-battery1", quantity: 4, note: "4x 200Ah bank" },
    { projectId: "proj-aegean-elec", productId: "s-battery-install", quantity: 1 },
    { projectId: "proj-aegean-elec", productId: "s-electrical", quantity: 1 },
    // Naftiki GMDSS
    { projectId: "proj-naftiki-gmdss", productId: "p-vhf2", quantity: 1 },
    { projectId: "proj-naftiki-gmdss", productId: "p-satphone1", quantity: 1 },
    { projectId: "proj-naftiki-gmdss", productId: "p-epirb1", quantity: 1 },
    { projectId: "proj-naftiki-gmdss", productId: "p-sart1", quantity: 2 },
    { projectId: "proj-naftiki-gmdss", productId: "s-gmdss-survey", quantity: 1 },
    { projectId: "proj-naftiki-gmdss", productId: "s-install-vhf", quantity: 1 },
    // Hellas Sonar
    { projectId: "proj-hellas-sonar", productId: "p-sounder1", quantity: 1 },
    { projectId: "proj-hellas-sonar", productId: "p-chart1", quantity: 1 },
    { projectId: "proj-hellas-sonar", productId: "s-install-gps", quantity: 1 },
    { projectId: "proj-hellas-sonar", productId: "s-network-setup", quantity: 1 },
    // Marine Deck
    { projectId: "proj-marine-deck", productId: "p-windlass1", quantity: 1 },
    { projectId: "proj-marine-deck", productId: "p-winch1", quantity: 4, note: "2 primary + 2 secondary" },
  ];

  for (const pi of projectItems) {
    await prisma.projectItem.create({ data: pi });
  }
  console.log("Project items seeded:", projectItems.length);

  // ── Project Tasks ──
  type TaskSeed = {
    id: string;
    projectId: string;
    title: string;
    description?: string;
    order: number;
    status: string;
    assignedToId?: string;
    startedAt?: Date;
    endedAt?: Date;
    parentId?: string;
  };

  const tasks: TaskSeed[] = [
    // Seaways Nav (in_progress — 40%)
    { id: "t-sw-1", projectId: "proj-seaways-nav", title: "Αποσυναρμολόγηση παλαιού εξοπλισμού", order: 0, status: "completed", assignedToId: maria?.id, startedAt: new Date("2026-02-01"), endedAt: new Date("2026-02-05") },
    { id: "t-sw-2", projectId: "proj-seaways-nav", title: "Εγκατάσταση NMEA 2000 backbone", order: 1, status: "completed", assignedToId: maria?.id, startedAt: new Date("2026-02-06"), endedAt: new Date("2026-02-10") },
    { id: "t-sw-3", projectId: "proj-seaways-nav", title: "Εγκατάσταση βάσης ραντάρ", order: 2, status: "in_progress", assignedToId: maria?.id, startedAt: new Date("2026-02-11") },
    { id: "t-sw-3a", projectId: "proj-seaways-nav", title: "Κοπή & συγκόλληση βάσης στήριξης", order: 0, status: "completed", assignedToId: kostas?.id, parentId: "t-sw-3" },
    { id: "t-sw-3b", projectId: "proj-seaways-nav", title: "Τοποθέτηση scanner unit", order: 1, status: "in_progress", assignedToId: maria?.id, parentId: "t-sw-3" },
    { id: "t-sw-4", projectId: "proj-seaways-nav", title: "Εγκατάσταση GPS & Chartplotter", order: 3, status: "pending", assignedToId: nikos?.id },
    { id: "t-sw-5", projectId: "proj-seaways-nav", title: "Εγκατάσταση Autopilot", order: 4, status: "pending", assignedToId: maria?.id },
    { id: "t-sw-5a", projectId: "proj-seaways-nav", title: "Σύνδεση hydraulic drive unit", order: 0, status: "pending", assignedToId: kostas?.id, parentId: "t-sw-5" },
    { id: "t-sw-5b", projectId: "proj-seaways-nav", title: "Calibration & sea trial", order: 1, status: "pending", assignedToId: maria?.id, parentId: "t-sw-5" },
    { id: "t-sw-6", projectId: "proj-seaways-nav", title: "Εγκατάσταση VHF", order: 5, status: "pending", assignedToId: nikos?.id },
    { id: "t-sw-7", projectId: "proj-seaways-nav", title: "Τελικές δοκιμές & παράδοση", order: 6, status: "pending", assignedToId: maria?.id },

    // Aegean Electrical (started — 15%)
    { id: "t-ae-1", projectId: "proj-aegean-elec", title: "Σχεδιασμός ηλεκτρολογικού πλάνου", order: 0, status: "completed", assignedToId: maria?.id, startedAt: new Date("2026-03-01"), endedAt: new Date("2026-03-05") },
    { id: "t-ae-2", projectId: "proj-aegean-elec", title: "Παραλαβή εξοπλισμού Victron", order: 1, status: "in_progress", assignedToId: kostas?.id, startedAt: new Date("2026-03-06") },
    { id: "t-ae-3", projectId: "proj-aegean-elec", title: "Αφαίρεση παλαιών μπαταριών", order: 2, status: "pending", assignedToId: maria?.id },
    { id: "t-ae-4", projectId: "proj-aegean-elec", title: "Εγκατάσταση battery bank 4x200Ah", order: 3, status: "pending", assignedToId: maria?.id },
    { id: "t-ae-5", projectId: "proj-aegean-elec", title: "Εγκατάσταση MultiPlus-II inverter", order: 4, status: "pending", assignedToId: maria?.id },
    { id: "t-ae-6", projectId: "proj-aegean-elec", title: "Καλωδίωση & ασφάλειες", order: 5, status: "pending", assignedToId: kostas?.id },
    { id: "t-ae-7", projectId: "proj-aegean-elec", title: "Ηλεκτρολογικός έλεγχος & θερμογραφία", order: 6, status: "pending", assignedToId: maria?.id },

    // Naftiki GMDSS (completed — 100%)
    { id: "t-nf-1", projectId: "proj-naftiki-gmdss", title: "Επιθεώρηση υπάρχοντος εξοπλισμού", order: 0, status: "completed", assignedToId: nikos?.id, startedAt: new Date("2026-01-15"), endedAt: new Date("2026-01-16") },
    { id: "t-nf-2", projectId: "proj-naftiki-gmdss", title: "Αντικατάσταση EPIRB", order: 1, status: "completed", assignedToId: nikos?.id, startedAt: new Date("2026-01-17"), endedAt: new Date("2026-01-17") },
    { id: "t-nf-3", projectId: "proj-naftiki-gmdss", title: "Εγκατάσταση Sailor 6222 VHF", order: 2, status: "completed", assignedToId: maria?.id, startedAt: new Date("2026-01-18"), endedAt: new Date("2026-01-20") },
    { id: "t-nf-4", projectId: "proj-naftiki-gmdss", title: "Εγκατάσταση Sailor 6110 Mini-C", order: 3, status: "completed", assignedToId: maria?.id, startedAt: new Date("2026-01-21"), endedAt: new Date("2026-01-24") },
    { id: "t-nf-5", projectId: "proj-naftiki-gmdss", title: "Τοποθέτηση AIS-SART x2", order: 4, status: "completed", assignedToId: nikos?.id, startedAt: new Date("2026-01-25"), endedAt: new Date("2026-01-25") },
    { id: "t-nf-6", projectId: "proj-naftiki-gmdss", title: "GMDSS Annual Survey & πιστοποίηση", order: 5, status: "completed", assignedToId: nikos?.id, startedAt: new Date("2026-01-26"), endedAt: new Date("2026-02-02") },
    { id: "t-nf-7", projectId: "proj-naftiki-gmdss", title: "Παράδοση πιστοποιητικών", order: 6, status: "completed", assignedToId: nikos?.id, startedAt: new Date("2026-02-03"), endedAt: new Date("2026-02-05") },

    // Hellas Sonar (assigned — 0%)
    { id: "t-hs-1", projectId: "proj-hellas-sonar", title: "Αυτοψία σκάφους & μετρήσεις", order: 0, status: "pending", assignedToId: kostas?.id },
    { id: "t-hs-2", projectId: "proj-hellas-sonar", title: "Εγκατάσταση transducer", order: 1, status: "pending", assignedToId: maria?.id },
    { id: "t-hs-3", projectId: "proj-hellas-sonar", title: "Εγκατάσταση S5100 module", order: 2, status: "pending", assignedToId: maria?.id },
    { id: "t-hs-4", projectId: "proj-hellas-sonar", title: "Εγκατάσταση Garmin chartplotter", order: 3, status: "pending", assignedToId: kostas?.id },
    { id: "t-hs-5", projectId: "proj-hellas-sonar", title: "Σύνδεση NMEA 2000", order: 4, status: "pending", assignedToId: maria?.id },
    { id: "t-hs-6", projectId: "proj-hellas-sonar", title: "Sea trial & calibration", order: 5, status: "pending", assignedToId: kostas?.id },

    // Marine Deck (assigned — 0%)
    { id: "t-md-1", projectId: "proj-marine-deck", title: "Αφαίρεση παλαιού windlass", order: 0, status: "pending", assignedToId: kostas?.id },
    { id: "t-md-2", projectId: "proj-marine-deck", title: "Εγκατάσταση Lewmar V5 windlass", order: 1, status: "pending", assignedToId: maria?.id },
    { id: "t-md-3", projectId: "proj-marine-deck", title: "Αφαίρεση παλαιών winches", order: 2, status: "pending", assignedToId: kostas?.id },
    { id: "t-md-4", projectId: "proj-marine-deck", title: "Εγκατάσταση 4x Lewmar 50ST winches", order: 3, status: "pending", assignedToId: maria?.id },
    { id: "t-md-5", projectId: "proj-marine-deck", title: "Ηλεκτρολογική σύνδεση windlass", order: 4, status: "pending", assignedToId: maria?.id },
    { id: "t-md-6", projectId: "proj-marine-deck", title: "Δοκιμές & παράδοση", order: 5, status: "pending", assignedToId: kostas?.id },
  ];

  for (const t of tasks) {
    await prisma.projectTask.upsert({
      where: { id: t.id },
      update: {},
      create: {
        id: t.id,
        projectId: t.projectId,
        title: t.title,
        description: t.description,
        order: t.order,
        status: t.status,
        assignedToId: t.assignedToId,
        startedAt: t.startedAt,
        endedAt: t.endedAt,
        parentId: t.parentId,
      },
    });
  }
  console.log("Project tasks seeded:", tasks.length);

  console.log("\n✅ Seed complete!");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
