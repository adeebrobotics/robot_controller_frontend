#set page(
  paper: "us-letter",
  margin: (left: 10mm, right: 10mm, top: 10mm, bottom: 10mm),
  numbering: "-1-",
  )

#grid(
  columns: (1fr),
  align: (left),
  image("Adeeb.png", width: 30%),
)
#align(
  center,
  text(20pt, rgb(21,76,140), weight:700)[
  Delta Robot Manual
])

Version: 2.0.0 \          
Last Updated: #datetime.today().display("[year]-[month padding:zero]-[day padding:zero]")

== Specification
- Up to 100 ppm
- Repeatability 0.05 mm
- Payload Max 15 kg
- Diameter reach 1000 mm
- Rz rotational axis (optional)

== Metal Stand Configuration
The robot is secured at three points using 16 mm holes located on the upper plate. It operates safely within an inner enclosure measuring 1300 mm × 1300 mm.
The inner metal tubes forming the "H" structure have dimensions of 50 mm × 50 mm. Precise alignment of the "H" configuration is crucial to ensure a perfect fit with the three mounting holes. 

#grid(
  columns: (1fr),
  align: (center),
  image("metal_stand.png", width: 80%),
)
#pagebreak()
== End Effector Configuration
The robot will be equipped with a standard vacuum suction cup apparatus, as shown in the image below.
#grid(
  columns: (1fr),
  align: (center),
  image("lower_plate.png", width: 90%),
)

=== Vacuum Suction Apparatus
#grid(
  columns: (1fr),
  align: (left),
  image("vacuum_suction_apparatus.png", width: 90%),
)
#pagebreak()
=== End Effector Mounting
To mount a custom end effector, please ensure compatibility with the vacuum cup adapter and/or with the end effector specified below. 
#grid(
  columns: (1fr),
  align: (center),
  image("end_effector.png", width: 60%),
)
=== Vacuum Cup Connector/Adapter
#grid(
  align: (center),
  image("vacuum_cup_connector.pdf", width: 90%),
)

== Reachable Workspace

#grid(
  columns: (1fr),
  align: (center),
  image("robot_workspace.png", width: 60%),
)
#grid(
  columns: (1fr),
  align: (center),
  image("top_robot_workspace.png", width: 60%),
)


== Control Panel Mounting
#grid(
  columns: (1fr),
  align: (center),
  image("control_panel_mounting.pdf", width: 90%),
)