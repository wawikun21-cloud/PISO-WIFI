# Coin slot fix - install and hardware setup

## What was wrong
1. "Insert Coin" never became "DONE PAYING": after the click, the screen read the OLD
   status (no lock yet), concluded the session ended, and reset itself to "Insert Coin".
2. Nothing read the coin acceptor. The server only counted coins posted to /insert.
3. "Done Paying" never saved anything or opened internet access. The 30s timeout and
   Cancel threw the inserted coins away.

## Install on the Orange Pi (copy files over, same paths)
    sudo apt install gpiod                      # only needed for the real coin acceptor
    cd /home/orangepi/vite-app/server && npm run migrate     # applies 005 (or MIGRATION_RUN=true)
    # rebuild the client the way you normally do, then restart the service
    sudo systemctl restart vite-app-portal.service

## Test WITHOUT hardware (on the Pi)
1. On a phone: Insert Coins -> Insert Coin (button becomes DONE PAYING, disabled).
2. On the Pi:  curl -X POST http://127.0.0.1/api/coin-slot/insert -H 'Content-Type: application/json' -d '{"value":5}'
3. The phone shows P5 and 01:00:00 and DONE PAYING turns on. Press it: internet opens.
   Totals are stored in the coin_transactions table.

## Connect the coin acceptor (NOT tested on real hardware)
- Allan 1239A: 12V power, COIN/pulse output, GND. Set the acceptor to the pulse count per coin
  you want (default expected: 1 pulse = P1, 5 = P5, 10 = P10, 20 = P20; change COIN_PULSE_MAP otherwise).
- The pulse wire is a 12V-level signal. The Orange Pi GPIO is 3.3V and will be damaged by 12V.
  Use an optocoupler (e.g. PC817) or a resistor divider/level shifter between the acceptor and the pin.
- Find the line number:  gpioinfo | less     (PA7 on the H3 is usually chip gpiochip0, line 7)
- Check pulses arrive:   sudo gpiomon --falling-edge gpiochip0 7     (libgpiod v1)
                         sudo gpiomon -e falling -c gpiochip0 7      (libgpiod v2)
  Insert a coin; you should see events. If you see them on rising instead, set COIN_GPIO_EDGE=rising.
- Add to the service environment (deploy/pisowifi.service or server/.env):
      COIN_GPIO_CHIP=gpiochip0
      COIN_GPIO_LINE=7
  The service user needs access to /dev/gpiochip0 (add it to the gpio group or run the check as root first).
- Watch it work:  journalctl -u vite-app-portal.service -f   -> "[CoinReader] 5 pulse(s) = P5"

## Behaviour changes to know about
- /api/coin-slot/insert now only works from the Pi itself (127.0.0.1) unless COIN_SIMULATE=true.
  Before, any phone could add free coins.
- Coin rates now come from the admin's Coin Rates (coin_denominations) at session start.
- After 30s with no new coin, coins already inserted are saved automatically. Cancel is blocked once coins are in.
- wifi_sessions.coupon_id may now be NULL (coin purchases have no coupon).
