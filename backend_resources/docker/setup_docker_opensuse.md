On recent openSUSE Tumbleweed, the `limits.conf` method you’re quoting still exists, but PAM isn’t the only layer anymore — **systemd now controls resource limits by default**, so editing `/etc/security/limits.conf` alone won’t have an effect for services like Docker.

Here’s how to raise `rtprio` on Tumbleweed so Docker containers can inherit it:

---

## **1️⃣ Create a realtime group**

```bash
sudo groupadd realtime
sudo usermod -aG realtime $USER
```

Log out and log back in so your group membership is active.

---

## **2️⃣ Set PAM limits for interactive shells**

Edit `/etc/security/limits.d/realtime.conf`:

```conf
@realtime   -  rtprio     99
@realtime   -  memlock    unlimited
```

This ensures that when a user in `realtime` logs in, they get higher limits in interactive shells.
**But:** services (like Docker) won’t see this unless systemd also allows it.

---

## **3️⃣ Allow higher limits in systemd**

Docker runs as a systemd service on Tumbleweed, so you need to override its unit:

```bash
sudo systemctl edit docker.service
```

Add:

```ini
[Service]
LimitRTPRIO=99
LimitMEMLOCK=infinity
```

Save and exit, then reload systemd:

```bash
sudo systemctl daemon-reexec
sudo systemctl restart docker
```

---

## **4️⃣ Pass limits to your container**

When running Docker containers, explicitly set:

```bash
docker run -it \
  --cap-add=sys_nice \
  --ulimit rtprio=99 \
  --ulimit memlock=-1 \
  your_image
```

---

## **5️⃣ Verify inside the container**

```bash
ulimit -r   # should print 99
ulimit -l   # should print unlimited
```

And test:

```bash
chrt -f 99 sleep 1
```

If no “Operation not permitted” appears, you have real-time thread access.

---

On Tumbleweed, **step 3 is the critical difference** compared to older openSUSE — if you skip the systemd override, `rtprio` will stay at `0` no matter what you put in `/etc/security/limits.conf`.

