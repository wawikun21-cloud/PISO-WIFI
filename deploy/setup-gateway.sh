#!/usr/bin/env bash
# Reference migration gateway setup. Run only on the approved Orange Pi test gateway.
# Usage: sudo ./setup-gateway.sh <WAN_IF> <LAN_IF>
set -euo pipefail

WAN="${1:-}"
LAN="${2:-}"
[ "$(id -u)" -eq 0 ] || { echo "Run with sudo."; exit 1; }
if [ -z "$WAN" ] || [ -z "$LAN" ] || [ "$WAN" = "$LAN" ]; then
  echo "Usage: sudo $0 <WAN_IF> <LAN_IF>"
  ip -br link
  exit 1
fi
for interface in "$WAN" "$LAN"; do
  ip link show "$interface" >/dev/null ||
    { echo "No interface named $interface"; exit 1; }
done

mkdir -p /etc/dnsmasq.d
cat > /etc/dnsmasq.d/pisowifi.conf <<DNS
interface=$LAN
except-interface=lo
bind-dynamic
dhcp-range=10.0.0.50,10.0.0.250,255.255.255.0,2h
dhcp-option=option:router,10.0.0.1
dhcp-option=option:dns-server,10.0.0.1
dhcp-authoritative
no-resolv
server=1.1.1.1
server=8.8.8.8
DNS

apt-get update
apt-get install -y dnsmasq nftables mariadb-server

cat > /etc/netplan/90-pisowifi.yaml <<NET
network:
  version: 2
  ethernets:
    0-pisolan:
      match:
        name: "$LAN"
      addresses: [10.0.0.1/24]
      dhcp4: false
      dhcp6: false
      link-local: []
      optional: true
NET
chmod 600 /etc/netplan/90-pisowifi.yaml
netplan apply

grep -q "^DNSMASQ_EXCEPT=" /etc/default/dnsmasq 2>/dev/null ||
  echo 'DNSMASQ_EXCEPT="lo"' >> /etc/default/dnsmasq
systemctl enable dnsmasq
systemctl restart dnsmasq

echo "net.ipv4.ip_forward=1" > /etc/sysctl.d/90-pisowifi.conf
sysctl --system >/dev/null

mkdir -p /etc/pisowifi
cat > /etc/pisowifi/firewall.nft <<NFT
table inet pisowifi
delete table inet pisowifi

table inet pisowifi {
  set allowed {
    type ether_addr
    flags timeout
  }

  chain prerouting {
    type nat hook prerouting priority dstnat; policy accept;
    iifname "$LAN" ether saddr != @allowed meta nfproto ipv4 tcp dport 80 dnat ip to 10.0.0.1:80
  }

  chain input {
    type filter hook input priority filter; policy accept;
    iifname "$LAN" udp dport { 53, 67 } accept
    iifname "$LAN" tcp dport { 53, 80 } accept
    iifname "$LAN" meta l4proto icmp accept
    iifname "$LAN" drop
  }

  chain forward {
    type filter hook forward priority filter; policy accept;
    iifname "$LAN" meta nfproto ipv6 drop
    iifname "$LAN" oifname != "$WAN" drop
    iifname "$LAN" ip daddr { 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 } drop
    iifname "$LAN" ether saddr != @allowed meta l4proto tcp reject with tcp reset
    iifname "$LAN" ether saddr != @allowed reject
  }

  chain postrouting {
    type nat hook postrouting priority srcnat; policy accept;
    ip saddr 10.0.0.0/24 oifname "$WAN" masquerade
  }
}
NFT

cat > /etc/systemd/system/pisowifi-firewall.service <<UNIT
[Unit]
Description=Pisowifi firewall
Before=network-pre.target
Wants=network-pre.target

[Service]
Type=oneshot
ExecStart=/usr/sbin/nft -f /etc/pisowifi/firewall.nft
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable pisowifi-firewall
systemctl restart pisowifi-firewall
