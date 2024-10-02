from setuptools import setup, find_packages

VERSION = '0.0.1' 
DESCRIPTION = 'robocontrol backend'
LONG_DESCRIPTION = 'Adeeb Robotics robot controller backend'

# Setting up
setup(
       # the name must match the folder name 'verysimplemodule'
        name="arbackend", 
        version=VERSION,
        author="",
        author_email="<youremail@email.com>",
        description=DESCRIPTION,
        long_description=LONG_DESCRIPTION,
        packages=find_packages(),
        install_requires=[flask], 

)