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

- A life-threatening emergency: stop configuring and call, text, or use
  satellite SOS now.
- You are about to transmit on a frequency you are not licensed or
  authorized to use.
- You plan to share medical, location, or safety details on a default
  mesh channel.
- Interference, jamming, or a transmitter that gets hot or smells like
  burning.

## Do this now

1. **Make a simple plan.** Name a primary and backup channel, check-in
   times, and a meeting point. Write it on paper for everyone.
2. **Use phone text first when possible.** Text messages use less
   network than calls and often get through when voice fails. Keep
   phones in power-saving mode.
3. **Keep a battery radio.** AM/FM and a NOAA weather radio give official
   alerts when cellular and internet fail.
4. **Follow radio procedure.** Say who you are, who you are calling,
   and keep it brief. Use "Over" when you finish a turn and "Out" when
   the exchange is done. Use the ITU phonetic alphabet (Alpha, Bravo,
   Charlie) for callsigns.
5. **Use the right channels.** In the U.S., FRS is low-power and
   unlicensed; GMRS needs a license; amateur radio needs an amateur
   license. Never test on aviation emergency 121.5 MHz, marine Channel
   16, or public-safety frequencies.
6. **Meshtastic / LoRa:** set the correct **Region** for your country.
   The default **LongFast** channel with key `AQ==` is public and
   published. Anyone nearby can read it. Create a private primary
   channel with a random key for private messages.
7. **Set realistic mesh expectations.** Default hop limit is 3. Delivered
   messages are not guaranteed; there is no general store-and-forward
   unless your network runs a Store & Forward server. Typical range is
   about 1-10 km; terrain, buildings, and antenna height change it a lot.
8. **Briar:** works directly over Bluetooth or Wi-Fi when internet is
   down, and over Tor when online. Both people need Briar. Direct range
   is short. Briar entered maintenance mode in July 2026, so check the
   project status before depending on it.
9. **Test before a crisis.** Run a weekly check-in, practice relaying,
   and keep spare batteries and a simple antenna.

## Do not

- Do not jam, transmit on emergency-only frequencies for fun, or boost
  power illegally.
- Do not assume mesh messages are private on a default channel.
- Do not send long messages or images over LoRa; its data rate is tiny.
- Do not rely on Bluetooth mesh apps as a guaranteed rescue link. They
  need the same app, close range, and working batteries.
- Do not let radios delay your emergency call.

## Lesser-known

- **Height beats power.** A node on a hill or upper floor reaches much
  farther than a higher-power node at ground level.
- **NIFOG frequencies** are for authorized public-safety users, not
  general chat. Know your local plan if you are a responder.
- **Default mesh settings are public by design.** Encryption keys must
  be changed for private use.
- **Phone SMS often works longer than mobile data.** A short text can
  reach family when apps fail.
- **Write a radio card:** names, channels, check-in times, and local
  emergency numbers. Tape it inside the shelter.

## Limits

This guide does not replace a license course, a radio manual, or your
local emergency communications plan. In an emergency, call emergency
services first.
