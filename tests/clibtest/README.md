## Simple C library wrapper for Python

### Setup

0. Create and activate virtual environment, skip if already done.
```bash
cd backend/clibtest
python3 -m venv venv # Create virtual environment
source venv/bin/activate # Activate virtual environment
```

1. Create the library and the test executable.
```bash
make
```

2. Run python setup script.
```bash
python setup.py build_ext --inplace
```

3. Run the test executable, or the python code that uses the library.
```bash
./main # C test code
# OR
python main.py # Python test code
```