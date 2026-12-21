---
title: Solar Power, Batteries, and Generators
category: 05-radio-solar-repair
updated: 2026-12-16
confidence: high
sources:
  - "Sandia SAND87-7023, Stand-Alone Photovoltaic Systems (1995)"
  - "NREL PV operations guidance (concepts only)"
  - "Battery University BU-410, charging at low temperatures"
  - "CDC and FEMA generator and CO safety"
---

# Solar Power, Batteries, and Generators

## Danger signs

- A lithium battery is swollen, hot, smoking, or making noise.
- Generator running indoors, in a garage, or near a window or vent.
- Carbon monoxide symptoms: headache, dizziness, confusion, nausea.
- Solar panel wiring loose, sparks, or a burning smell.
- Lead-acid battery hissing or leaking; hydrogen gas near a flame.

## If no help is coming

Assume no outside service, supply, or expert is on the way. Use the steps below with what you have
and the people near you. Start with the danger signs, then follow the actions in order.

## Do this now

1. **Make an energy budget.** List each device's watts times hours per day. A phone is about 15 Wh
   per charge; an LED light might use 5 W for 5 hours. Add about 30% for losses.
2. **Size roughly.** Daily watt-hours divided by 3-5 good sun hours, then divided by 0.7, gives an
   approximate panel wattage. Use this only for planning.
3. **Battery capacity.** LiFePO4 (LFP) can use about 80% of its rated capacity; lead-acid about 50%.
   Match the battery to your daily needs and inverter idle draw.
4. **Cold charging rule.** Do not charge LiFePO4 below **0 C (32 F)** unless the maker rates it for
   cold charging; some require 5 C (41 F). Discharge limits vary, often -10 C to -20 C. Check the
   datasheet. Warm the battery to the rated range before charging.
5. **Use charge controllers and fuses.** A solar panel needs a charge controller (MPPT is better in
   low light and cold). Fuse wiring at the battery. Cover panels with an opaque cloth before
   connecting wires.
6. **Small systems:** a 60-100 W folding panel with USB-C PD or a small power station charges
   phones, radios, lights, and a tablet. A larger system needs proper planning.
7. **Generators:** run outdoors only, at least **20 ft (6 m)** from windows, doors, and vents. Never
   backfeed a home outlet. Use a transfer switch installed by an electrician and a CO alarm.
8. **Battery fire:** stop charging, unplug if safe, and evacuate. Keep everyone away. Do not touch a
   swollen or burning battery. Isolate it from flammable material only if you can do so safely.

## Do not

- Do not charge LiFePO4 below 0 C (32 F) unless the maker allows it.
- Do not connect a panel directly to a battery without a controller.
- Do not short battery terminals or reverse polarity.
- Do not use an indoor generator, charcoal grill, or camp stove.
- Do not use a car battery in a sealed room; it can release hydrogen.
- Do not open mains wiring, inverters, or high-voltage equipment.

## Lesser-known

- **Cold cuts battery capacity** for a while. Keep power banks in a
  jacket pocket inside.
- **Panels like cold, clear sun.** Heat reduces output; partial shade
  can cut it sharply.
- **Inverters draw power even when idle.** Turn them off when not in
  use.
- **USB-C PD devices negotiate voltage.** Use a good cable rated for
  the power you need.
- **Fuses protect wires, not just devices.** Use the correct fuse and
  wire gauge.
- **Phone battery care:** keep between 20% and 80% when practical, and
  avoid charging in hot cars.

## Limits

Mains electrical work, generator hookups, and large solar arrays need a
qualified electrician. Assume no outside help is coming. Use only safe,
small systems and follow the maker's manual.

## See also

- [Basic Electronics and Gear Repair](../05-radio-solar-repair/04-electronics-repair.md) — Radio,
  Solar, and Repair
- [Lighting — Lamps, Candles, and Batteries](../11-energy-heat/06-lighting-candles-lamps.md) —
  Energy, Fuel, and Heat
- [Micro-Hydro and Small Wind Power](../11-energy-heat/04-microhydro-small-wind.md) — Energy, Fuel,
  and Heat
- [Radio, Phone, and Mesh Communications](../05-radio-solar-repair/01-radio-mesh-comms.md) — Radio,
  Solar, and Repair
