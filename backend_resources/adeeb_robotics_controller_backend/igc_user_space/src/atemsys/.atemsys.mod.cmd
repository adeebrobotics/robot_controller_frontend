savedcmd_atemsys.mod := printf '%s\n'   atemsys.o | awk '!x[$$0]++ { print("./"$$0) }' > atemsys.mod
