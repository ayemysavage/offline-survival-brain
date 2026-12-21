---
title: Radio, Phone, and Mesh Communications
category: 05-radio-solar-repair
updated: 2026-12-16
confidence: high
sources:
  - "CISA NIFOG 2.02 (Jan 2025) and AUXFOG 1.1 (2016)"
  - "Meshtastic documentation (2026)"
  - "TAC RADIOS, ATP 6-02.72 / MCRP 3-40.3A (2013)"
  - "FCC amateur radio and emergency communications rules"
---

# Radio, Phone, and Mesh Communications

## Danger signs

- A life-threatening emergency: stop configuring the radio and act now
  with what you have.
- You are about to transmit on a frequency you are not licensed or
  authorized to use.
- You plan to share medical, location, or safety details on a default
  mesh channel.
- Interference, jamming, or a transmitter that gets hot or smells like
  burning.

## If no help is coming

Assume no outside service, supply, or expert is on the way. Use the steps below with what you have
and the people near you. Start with the danger signs, then follow the actions in order.

## Do this now

1. **Make a simple plan.** Name a primary and backup channel, check-in times, and a meeting point.
   Write it on paper for everyone.
2. **Use text first when a network is working.** Text messages use less network than calls and often
   get through when voice fails. Keep phones in power-saving mode.
3. **Keep a battery radio.** AM/FM and a NOAA weather radio give official alerts when cellular and
   internet fail.
4. **Follow radio procedure.** Say who you are, who you are calling, and keep it brief. Use "Over"
   when you finish a turn and "Out" when the exchange is done. Use the ITU phonetic alphabet (Alpha,
   Bravo, Charlie) for callsigns.
5. **Use the right channels.** In the U.S., FRS is low-power and unlicensed; GMRS needs a license;
   amateur radio needs an amateur license. Never test on aviation emergency 121.5 MHz, marine
   Channel 16, or public-safety frequencies.
6. **Meshtastic / LoRa:** set the correct **Region** for your country. The default **LongFast**
   channel with key `AQ==` is public and published. Anyone nearby can read it. Create a private
   primary channel with a random key for private messages.
7. **Set realistic mesh expectations.** Default hop limit is 3. Delivered messages are not
   guaranteed; there is no general store-and-forward unless your network runs a Store & Forward
   server. Typical range is about 1-10 km; terrain, buildings, and antenna height change it a lot.
8. **Briar:** works directly over Bluetooth or Wi-Fi when internet is down, and over Tor when
   online. Both people need Briar. Direct range is short. Briar entered maintenance mode in July
   2026, so check the project status before depending on it.
9. **Test before a crisis.** Run a weekly check-in, practice relaying, and keep spare batteries and
   a simple antenna.

## Do not

- Do not jam, transmit on emergency-only frequencies for fun, or boost
  power illegally.
- Do not assume mesh messages are private on a default channel.
- Do not send long messages or images over LoRa; its data rate is tiny.
- Do not rely on Bluetooth mesh apps as a guaranteed rescue link. They need the same app, close
  range, and working batteries.
- Do not let radios delay first aid or safety.

## Lesser-known

- **Height beats power.** A node on a hill or upper floor reaches much farther than a higher-power
  node at ground level.
- **NIFOG frequencies** are for authorized public-safety users, not general chat. Know your local
  plan if you are a responder.
- **Default mesh settings are public by design.** Encryption keys must
  be changed for private use.
- **Phone SMS often works longer than mobile data.** A short text can
  reach family when apps fail.
- **Write a radio card:** names, channels, check-in times, and meeting points. Tape it inside the
  shelter.

## Limits

This guide does not replace a license course or a radio manual. Assume no
outside service or expert is on the way. Use your radio plan to reach
people nearby and start first aid or safety steps yourself.

## See also

- [Satellite SOS and Offline Apps](../05-radio-solar-repair/02-satellite-offline-apps.md) — Radio,
  Solar, and Repair
- [Neighborhood Emergency Plans](../17-community-safety/01-neighborhood-emergency-plan.md) —
  Community Rules and Safety
- [Household Plan Template — One Page for Surviving and Thriving](../00-thriving-roadmap/02-household-plan-template.md)
  — Start Here: Thrive After Collapse
- [Solar Power, Batteries, and Generators](../05-radio-solar-repair/03-solar-batteries.md) — Radio,
  Solar, and Repair
