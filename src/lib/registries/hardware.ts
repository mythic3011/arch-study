export interface HardwareTermDefinition {
  readonly term: string;
  readonly meaning: string;
  readonly infrastructureAnalogy: string;
  readonly example: string;
}

export const hardwareTaxonomy = Object.freeze({
  title: "Hardware taxonomy — IC → CPU → MCU / SoC",
  headers: Object.freeze(["Term", "Meaning", "Docker / infra mental model", "Example"]),
  rows: Object.freeze<HardwareTermDefinition[]>([
    {
      term: "IC chip",
      meaning: "Integrated circuit; a physical semiconductor chip category",
      infrastructureAnalogy: "Physical hardware package / deployable unit",
      example: "CPU chip, RAM chip, ESP32",
    },
    {
      term: "CPU",
      meaning: "Processing unit that executes instructions",
      infrastructureAnalogy: "Compute engine / worker",
      example: "x86 core, Xtensa core",
    },
    {
      term: "Microprocessor",
      meaning: "CPU-focused IC",
      infrastructureAnalogy: "Compute service that still depends on external RAM/I/O",
      example: "8086",
    },
    {
      term: "Microcontroller",
      meaning: "CPU + memory + peripherals in one IC",
      infrastructureAnalogy: "Small docker-compose stack in one box",
      example: "ESP32 class device",
    },
    {
      term: "SoC",
      meaning: "Many system components integrated on one chip",
      infrastructureAnalogy: "Whole platform stack integrated together",
      example: "ESP32, phone SoCs",
    },
  ]),
  hint: "Hierarchy idea: IC is the broad hardware category. CPU describes a processing role. Microprocessor / microcontroller / SoC describe different integration levels.",
});
