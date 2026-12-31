export interface Step {
  /** Which part of the 3D model this step lights up. */
  part: string;
  name: string;
  text: string;
}

export interface DataCentreSystem {
  id: string;
  name: string;
  title: string;
  summary: string;
  description: string;
  /** Frame the hall only, for systems with nothing in the plant yard. */
  close?: boolean;
  stepsTitle: string;
  steps: Step[];
  planner: [string, string][];
  tests: [string, string][];
  choices: { title: string; items: [string, string][] };
  sources: [string, string][];
}

const LEVELS: [string, string] = ["Archdesk: commissioning levels L1 to L5", "https://archdesk.com/blog/data-center-commissioning-levels"];
const LEAD_TIMES: [string, string] = ["Terrapin Construction Group: 2026 lead times (US quotes)", "https://terrapincg.com/news/switchgear-transformer-generator-lead-times-2026"];

export const SYSTEMS: DataCentreSystem[] = [
  {
    id: "cooling",
    name: "Cooling",
    title: "How a data centre stays cool",
    summary: "Air handlers, chilled water and chillers, and the order they have to be built in.",
    description: "How data centre cooling works, from server to chiller: hot aisles, CRAH units, chilled water and chillers, in 3D, with what a planner has to watch.",
    stepsTitle: "Follow the heat",
    steps: [
      { part: "servers", name: "Servers give off heat", text: "Cool air enters the front of each rack and leaves hot at the back. ASHRAE guidance puts the supply air at 18 to 27°C." },
      { part: "ducts", name: "Hot air is kept apart", text: "Racks stand back to back, so all the hot air collects in one aisle. Ducts carry it away before it can mix with the cool side." },
      { part: "crah", name: "Air handlers take the heat out", text: "In a CRAH unit, fans push the hot air across coils filled with chilled water. The air goes back to the hall cool and the water leaves warm." },
      { part: "pipes", name: "Water carries it outside", text: "Pumps keep the loop moving. In the model, blue is the cold supply and red is the warm return." },
      { part: "chillers", name: "Chillers reject it", text: "Chillers cool the water again and release the heat to the outside air. Then the loop starts over." },
    ],
    planner: [
      ["Order the chillers early", "Published 2026 lead times run from about 16 to 60 weeks, depending on size and on who is quoting. Get your own supplier's date in writing."],
      ["Finish overhead work before racks", "Pipes and ducts sit above the rows. Installing them over live equipment is slow and risky."],
      ["Allow time to flush and test pipework", "Pressure testing, flushing and water treatment come before the units are connected. They often go missing from a first programme."],
      ["Link cooling to power and controls", "Chillers can't be proven without permanent power, and the sequences can't be proven without the controls."],
    ],
    tests: [
      ["Factory", "The chiller is run and measured before it ships."],
      ["Delivery and installation", "What arrived matches what was tested, and it's fitted as drawn."],
      ["Each part alone", "Pumps and fans are run briefly. Valves are stroked open and shut."],
      ["The system", "The plant holds its water temperature while the heat load is stepped up with load banks."],
      ["Everything together", "Mains power is cut on purpose. Cooling has to ride through the change to generators."],
    ],
    choices: {
      title: "Other ways to cool a hall",
      items: [
        ["CRAC", "Uses refrigerant in the unit itself instead of chilled water. Simpler, and common in smaller rooms."],
        ["Direct to chip", "Liquid runs through cold plates on the processors. Suited to dense AI racks that air struggles with."],
        ["Immersion", "Whole servers sit in a fluid that doesn't conduct electricity."],
      ],
    },
    sources: [
      ["phoenixNAP: power and cooling", "https://phoenixnap.com/blog/data-center-power-and-cooling"],
      ["Data Center Frontier: cooling explained", "https://www.datacenterfrontier.com/cooling/article/55389787/tech-explainer-data-center-cooling-air-evaporative-liquid-and-hybrid-approaches"],
      ["Compute Law: ordering long-lead equipment", "https://computelaw.blog/construction/ordering-long-lead-equipment-ai-data-centers/"],
      ["GCC Data Centers: 2026 lead times", "https://www.gccdatacenters.com/blog/our-blog-1/data-center-equipment-lead-times-in-2026-what-gcc-projects-are-waiting-for-31"],
      ["iRecruit: lead times for project managers", "https://www.irecruit.co/insights/how-data-center-construction-project-managers-manage-equipment-lead-times"],
      LEVELS,
    ],
  },
  {
    id: "power",
    name: "Power",
    title: "How a data centre rides out a power cut",
    summary: "Transformer, switchgear, UPS, busway and generators, and why they drive the programme.",
    description: "Data centre power explained in 3D: transformer, switchgear, UPS, busway and generators, N+1 and 2N redundancy, 2026 lead times and testing.",
    stepsTitle: "Follow the power",
    steps: [
      { part: "transformer", name: "Transformer", text: "Power arrives from the grid at high or medium voltage. The transformer steps it down to a level the building can use." },
      { part: "switchgear", name: "Switchgear", text: "Splits the supply into circuits, protects each one, and lets a section be isolated for work." },
      { part: "ups", name: "UPS", text: "Cleans the supply and holds stored energy. When the grid fails, the UPS carries the servers until the generators are ready." },
      { part: "busway", name: "Busway", text: "Copper or aluminium bars over the racks. Power is tapped off wherever a rack needs it." },
      { part: "generator", name: "Generators", text: "Start on their own when the grid fails, and are ready within seconds to about half a minute. Then they carry the servers and the cooling for as long as there is fuel." },
    ],
    planner: [
      ["Place the big orders first", "US quotes in November 2026: medium-voltage switchgear 52 to 80 weeks, pad-mount transformers 40 to 65, generators 50 to 78 or more, UPS 30 to 48."],
      ["Hold the factory test dates", "Missing a factory test slot can move a shipping date by weeks. Treat it as a milestone, not a note."],
      ["Make first power a key milestone", "Cooling tests, controls and most commissioning wait behind it. The utility connection has its own timeline."],
      ["Plan the rooms around the equipment", "Switchgear and UPS are large and heavy. Access routes and plinths must be ready, and the room clean and dry."],
    ],
    tests: [
      ["Factory", "The UPS transfers under load, the generator takes load in steps, and breakers are timed."],
      ["Delivery and installation", "Checks for shipping damage, tightness of connections and matching software versions."],
      ["Each part alone", "Every breaker's status is checked against what the control system shows."],
      ["The system", "The UPS carries a load bank. Generators start and take load on a simulated mains failure."],
      ["Everything together", "The mains is really cut. The UPS holds, the generators start and synchronise, and nothing in the hall notices."],
    ],
    choices: {
      title: "How much spare is enough?",
      items: [
        ["N", "Exactly what the load needs. One failure takes something down."],
        ["N+1", "One extra unit. Any single unit can fail or be serviced."],
        ["2N", "Two complete, separate systems. One whole side can be lost."],
      ],
    },
    sources: [
      ["Consulting-Specifying Engineer: power components", "https://www.csemag.com/know-the-electrical-power-components-in-a-data-center/"],
      ["Legrand: guide to data centre power", "https://www.legrand.com/datacenter/en/news/our-guide-to-data-center-power-supply-what-you-must-know"],
      LEAD_TIMES,
      LEVELS,
    ],
  },
  {
    id: "network",
    name: "Network and cabling",
    title: "How a data centre is wired",
    summary: "From the carrier's fibre to the server, and why cabling is so often on the critical path.",
    description: "Data centre network cabling explained in 3D: entrance room, main distribution area, containment, backbone and horizontal cabling, and how to plan it.",
    close: true,
    stepsTitle: "Follow the data",
    steps: [
      { part: "mda", name: "Main distribution area", text: "Fibre from the carriers lands in an entrance room and is patched through to here. The core switches and routers sit in these cabinets." },
      { part: "trays", name: "Containment", text: "Trays and ladders over the rows give cables a route. Fibre and copper, and the two halves of a redundant pair, are normally kept apart." },
      { part: "cables", name: "Backbone and row cabling", text: "Backbone links run from the main area to each row. Row cabling then goes to the racks. Standard copper links are limited to 100 metres." },
      { part: "racks", name: "Racks", text: "Each rack has patch panels, so equipment can change without touching the fixed cabling behind it." },
      { part: "servers", name: "Servers and switches", text: "Fitted last. Each server usually connects to two switches, so losing one doesn't take it offline." },
    ],
    planner: [
      ["Freeze the rack layout", "Every cable length and label depends on it. A late layout change means pulling cable twice."],
      ["Containment first, then cable, then racks", "Cable needs a finished route, and terminations need racks fixed in place. Work can overlap row by row, not all at once."],
      ["Count terminations, not metres", "Pulling is quick. Terminating, labelling and testing thousands of ends is where the time goes."],
      ["Protect the clean room", "Dust ruins fibre ends. Terminate after dirty trades leave, and show that handover as a milestone."],
    ],
    tests: [
      ["Factory", "Pre-made fibre assemblies arrive with their own test results."],
      ["Delivery and installation", "Routes, bend radius and labels are checked against the drawings."],
      ["Each link alone", "Every copper and fibre link is tested and the result saved against its label."],
      ["The system", "Switches are powered up and links are failed over on purpose."],
      ["Everything together", "The network stays up through the full power-failure test."],
    ],
    choices: {
      title: "Names you'll see on the drawings",
      items: [
        ["Entrance room", "Where the outside carriers' cables meet the building's own."],
        ["MDA and HDA", "The main and the row-level distribution areas."],
        ["EDA", "The equipment distribution area: the racks themselves."],
      ],
    },
    sources: [
      ["Fluke Networks: data centre cabling", "https://flukenetworks.com/expertise/learn-about/data-centers"],
      ["Cabling Installation & Maintenance: TIA-942 design", "https://www.cablinginstall.com/home/article/16467062/a-standards-based-design-in-the-data-center"],
      ["Corning: data centre FAQ", "https://www.corning.com/data-center/emea/en/home/support-center/frequently-asked-questions.html"],
      LEVELS,
    ],
  },
  {
    id: "controls",
    name: "Controls and security",
    title: "How a data centre watches itself",
    summary: "BMS, power monitoring, access control and CCTV: installed late, needed by everyone.",
    description: "Data centre BMS, EPMS, DCIM, access control and CCTV explained in 3D, with the interfaces and sequence a planner has to manage.",
    close: true,
    stepsTitle: "Follow the signal",
    steps: [
      { part: "sensors", name: "Sensors", text: "Temperature, humidity, pressure, leak and power readings come from across the hall and the plant." },
      { part: "bms", name: "Controllers", text: "Panels gather those signals and run the plant: start a pump, open a valve, bring on the standby unit." },
      { part: "bms", name: "BMS, EPMS and DCIM", text: "The BMS runs and alarms the building. The EPMS follows the electrical system. DCIM adds rack-level detail for the IT team." },
      { part: "door", name: "Access control", text: "Doors open only for the right people, and every entry is recorded. Sensitive areas often need two checks." },
      { part: "cameras", name: "CCTV", text: "Covers doors and aisles, so that any alarm can be checked on screen straight away." },
    ],
    planner: [
      ["Agree the points list early", "It names every signal between the plant and the controls. Panels, cabling and software all wait on it."],
      ["Put every interface in the programme", "Chillers, UPS, generators, fire and doors all connect here. Each one needs a date from another contractor."],
      ["Don't let it be squeezed", "Controls finish last, so earlier delays land on them. Keep their testing time visible and protected."],
      ["Bring security in before the servers", "The owner's equipment rarely arrives until the hall can be locked and recorded."],
    ],
    tests: [
      ["Factory", "Panels and software are proven on a bench with simulated signals."],
      ["Delivery and installation", "Labels, wiring and software versions are checked."],
      ["Each point alone", "Every sensor and command is checked from the device to the screen."],
      ["The system", "Sequences are run under load, including what happens when a sensor lies."],
      ["Everything together", "During the power-failure test, the right alarms arrive in the right order."],
    ],
    choices: {
      title: "Three screens, three jobs",
      items: [
        ["BMS", "Building management: cooling, ventilation, alarms."],
        ["EPMS", "Electrical power monitoring: loads, breakers, power quality."],
        ["DCIM", "Infrastructure management for IT: racks, capacity, trends."],
      ],
    },
    sources: [
      ["TechTarget: BMS and DCIM compared", "https://www.techtarget.com/searchitoperations/tip/Know-your-data-center-monitoring-system"],
      ["Consulting-Specifying Engineer: energy monitoring Q&A", "https://www.csemag.com/your-questions-answered-energy-management-in-data-centers/"],
      ["Siemens: BMS and EPMS integration", "https://www.siemens.com/th-th/industries/data-centers/bms-epms-integration/"],
      LEVELS,
    ],
  },
  {
    id: "fire",
    name: "Fire protection",
    title: "How a data centre stops a fire early",
    summary: "Air sampling, clean agent gas and pre-action sprinklers, and the tests that hold up handover.",
    description: "Data centre fire protection explained in 3D: aspirating smoke detection, clean agent gas, pre-action sprinklers, and what to put in the programme.",
    close: true,
    stepsTitle: "Follow the alarm",
    steps: [
      { part: "detect", name: "Sample the air", text: "Fast airflow thins out smoke, so ordinary detectors can miss it. Aspirating detection draws air through small pipes and tests it all the time." },
      { part: "bms", name: "Confirm it", text: "The panel normally waits for a second detector to agree before releasing anything, which avoids a costly false discharge." },
      { part: "door", name: "Warn people", text: "Alarms sound, and a short delay gives everyone time to leave. Doors, dampers and ventilation react as designed." },
      { part: "gas", name: "Release clean agent", text: "Gas stored in cylinders floods the room and puts the fire out without leaving water or residue on the servers." },
      { part: "sprinkler", name: "Hold water in reserve", text: "Pre-action sprinkler pipes stay dry until detection confirms a fire, so a knocked sprinkler head doesn't soak the hall." },
    ],
    planner: [
      ["Bring the authority in early", "Civil Defence or the local authority approves the design and witnesses tests. Their dates aren't yours to move."],
      ["Seal the room before testing it", "Gas only works in a tight room. The integrity test waits for every wall, floor and cable opening to be sealed."],
      ["Lock down late openings", "One new cable hole after the test can mean sealing and testing again."],
      ["Programme the interfaces", "Fire links to ventilation, access control, power and the BMS. Test the full cause and effect, not just the panel."],
    ],
    tests: [
      ["Factory", "Panels and cylinders arrive with their certificates."],
      ["Delivery and installation", "Pipe routes, supports and nozzle positions match the approved drawings."],
      ["Each part alone", "Every detector and sounder is triggered. Smoke tests check how quickly air sampling responds."],
      ["The system", "Cause and effect is proven line by line, with the gas release isolated. The room integrity test is passed."],
      ["Everything together", "A fire signal and a power failure are tested against each other's sequences."],
    ],
    choices: {
      title: "Ways to put it out",
      items: [
        ["Clean agent", "Leaves no residue. The usual choice where equipment matters most."],
        ["Pre-action sprinkler", "Protects the building, with dry pipes until a fire is confirmed."],
        ["Water mist", "Uses far less water than sprinklers, in very fine drops."],
      ],
    },
    sources: [
      ["Consulting-Specifying Engineer: fire suppression", "https://www.csemag.com/articles/data-center-fire-suppression/"],
      ["Johnson Controls: fire protection of data centres", "https://johnsoncontrols.com/building-insights/feature-story/fire-protection-of-data-centers"],
      ["Honeywell: aspirating detection", "https://www.honeywell.com/us/en/insights/articles/holistic-fire-protection-for-data-centers"],
      LEVELS,
    ],
  },
];
