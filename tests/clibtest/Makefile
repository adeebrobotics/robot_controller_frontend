# Compiler
CC = gcc

# Compiler flags
CFLAGS = -I. -fPIC  # Include current directory for headers and position-independent code for shared library

# Linker flags
LDFLAGS = -L. -ltestlib  # Link against the testlib library in the current directory

# Source files
LIB_SRCS = testlib.c
MAIN_SRCS = main.c

# Object files
LIB_OBJS = $(LIB_SRCS:.c=.o)
MAIN_OBJS = $(MAIN_SRCS:.c=.o)

# Shared library
LIBRARY = libtestlib.so

# Executable name
TARGET = main

# Default target
all: $(LIBRARY) $(TARGET)

# Rule to build the shared library
$(LIBRARY): $(LIB_OBJS)
	$(CC) -fPIC -shared -o $@ $^