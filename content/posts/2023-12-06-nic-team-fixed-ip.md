+++
title = "Assigning a Fixed IP Address to a NIC Team in Windows Server"
date = 2023-12-06
path = "2023/12/06/nic-team-fixed-ip"

[taxonomies]
categories = ["Software", "Home Lab", "Infrastructure"]

[extra]
image = "content/images/windows-server-manager-nic-team.png"
image_alt = "The Windows Server Manager Local Server properties pane for a machine named QUASAR, showing NIC Teaming enabled and the NIC Team's IPv4 address assigned by DHCP, on Windows Server 2022 Standard."
+++
Ever since setting up a [Lack Rack Plex NAS](/2020/02/01/lack-rack-plex-nas-part-1/) a few years ago (which I have since upgraded to a "real" rack),
I've had trouble with the fixed IP address I assigned to the server in [my Unifi network setup](/2020/08/08/switching-to-unifi/).

I had configured a fixed IP in my Unifi admin console, which *should* result in the server always getting assigned the same IP address after every restart.

{{ <figure filename="unifi-nic-team-fixed-ip.png" alt="The UniFi Network settings panel for client QUASAR, with the Fixed IP Address checkbox enabled and set to 192.168.1.210." description="Assigning a Fixed IP address in the Unifi Network console" /> }}

I also set up a port forwarding rule so that incoming Plex traffic to my network would be forwarded to my Plex server.

{{ <figure filename="unifi-nic-team-port-forward.png" alt="A UniFi Network port forwarding rule named Plex configured to forward port 32400 to IP address 192.168.1.210." description="Creating a port forwarding rule in the Unifi Network console" /> }}

However, whenever my server would reboot (after installing Windows Server updates, usually) - Plex would stop being accessible from outside my home network. The server would be assigned an IP address that was not the fixed IP I had configured. I couldn't figure this out for the longest time, so I would just go into the Unifi console and update the port forwarding rule to point to the new IP my server had been assigned (this wasn't *that* frequent).

However, after a lot of trial and error, I finally figured out and resolve this issue. The problem was due to the fact that I have my Plex server (a used Dell PowerEdge R710 I bought on eBay) - set up to use an LACP-enabled NIC Team.

## The Solution

So, when you have a NIC Team configured in Windows Server, it turns out that the MAC Address of the "virtual NIC" that Windows Server creates (which really distributes traffic across the physical NICs that are members of the team) doesn't get assigned a MAC address.

{{ <figure filename="windows-server-device-manager-nic-team.png" alt="The Windows Device Manager Network adapters list showing the Microsoft Network Adapter Multiplexor Driver above four physical QLogic BCM5709C Gigabit Ethernet adapters." description="Virtual and Physical NICs in Device Manager" /> }}

By default, Windows Server just picks the MAC address of one of the NIC Team's member NICs on startup as the MAC address for the team.

However, the really tricky bit is that this is done in a non-deterministic fashion. You might reasonably expect that Windows Server would always pick the NIC in the first PCI slot (or some other physical attribute) as the NIC to use as the MAC address for the virtual adapter. That way, when you assign a fixed IP to the virtual adapter, it would work every time.

This isn't the case. It just picks one seemingly at random, so your fixed IP will be assigned to the NIC team if it happens to pick the MAC address that is associated to the fixed IP, but that's a one-in-four shot in the case of my server.

{{ <figure filename="windows-server-nic-team-properties.png" alt="The Advanced tab of the Microsoft Network Adapter Multiplexor Driver Properties dialog, showing the MAC Address property defaulting to Not Present." description="By default, the NIC Team's virtual adapter MAC Address is 'Not Present'" /> }}

To address this, you can edit the MAC address of the NIC Team's virtual adapter, and just assign it a made-up, fake MAC address (just make sure it's unique on your network).

{{ <figure filename="duck-duck-go-mac-address-generator.png" alt="A DuckDuckGo search for 'mac address generator' displaying an instant answer with the random MAC address CE:3A:BD:59:E5:A5." description="DuckDuckGo to the rescue!" /> }}

If you [search for 'MAC address generator' in DuckDuckGo](https://duckduckgo.com/?q=mac+address+generator) (my search engine of choice), it'll spit out a random MAC address. Just copy and paste that into the "Value" box in the adapter driver's properties window as shown above (you'll need to remove any colons first).

{{ <figure filename="windows-server-nic-team-properties-with-mac-address.png" alt="The Microsoft Network Adapter Multiplexor Driver Properties Advanced tab with the MAC Address value set to CE3ABD59E5A5 without colons." description="Note: you have to remove the colons from the MAC Address before entering it into this input." /> }}

Now, if you go create a fixed IP address to the new device on your router (after deleting the old assignment to a physical NIC's MAC address, natch), it should actually get assigned to your virtual NIC team every time, no matter which NIC is chosen as the "primary" member of the NIC team after a reboot.

{{ <figure filename="nic-team-plex-remote-access.png" alt="The Plex Remote Access settings screen for QUASAR showing 'Fully accessible outside your network' with private IP 192.168.1.210 on port 32400." description="My server is actually using the fixed IP address I assigned to it, wow!" /> }}

Victory!
