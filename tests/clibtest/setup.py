# setup.py

from setuptools import setup, Extension
from Cython.Build import cythonize

extensions = [
    Extension(
        "testwrapper",
        sources=["testwrapper.pyx"],
        include_dirs=["./"],  # Path to your C library headers
        libraries=["testlib"],  # Name of your C library
        library_dirs=["./"],  # Path to your C library
    )
]

setup(
    ext_modules=cythonize(extensions),
)