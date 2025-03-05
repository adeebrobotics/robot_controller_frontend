Thank you for using our fabulous Adeeb Robotics Controller!

To run simply follow the steps below:

1. Download a tesseract image to text pre-trained ai model and place it in the ai_models folder by running:
   `wget https://github.com/tesseract-ocr/tessdata/raw/main/eng.traineddata` in the ai_models folder
2. Update the app_config.yml file to match your hardware configuration, you may refer to "Coordinate system defines.pdf"
3. Update the demo_application.py script to match your motion application
4. Launch the real time server by running: `sudo ./adeeb_robotics_controller <adapter_name>`, use Cntrl + C to exit.
5. In another terminal, run the python application script, by running: `python3 demo_application.py`
