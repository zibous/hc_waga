import sys
import os
from baseDeviceClass import load_devices_from_yaml

filename = "devices.yaml"
devices = load_devices_from_yaml(filename)

for d in devices:
    print(d.name, d.url)


