# testlibwrapper.pyx

cdef extern from "testlib.h":
    int add(int a, int b)
    int subtract(int a, int b)

def py_add(a: int, b: int) -> int:
    return add(a, b)

def py_subtract(a: int, b: int) -> int:
    return subtract(a, b)