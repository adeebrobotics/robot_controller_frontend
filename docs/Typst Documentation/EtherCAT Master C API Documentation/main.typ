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
  text(18pt, rgb(21,76,140), weight:700)[
  EtherCAT Master C API Documentation
])

 #show table.cell: it => {
   if it.y == 0 {
     set text(white)
     strong(it)
   } else if it.body == [] {
      //Replace empty cells with 'N/A'
     pad(it.inset)[_N/A_]
   } else {
     it
   }
 } 

#set table(

  fill: (_, y) =>
    if y == 0 {
      rgb(21,76,140)
    },
  align: (x, y) => if x == 0 or y == 0 { left } else { left },
)

#show table.cell.where(y: 0): set text(white, weight: "bold")

API Version: 0.1.12 \          
Last Updated: 2025-04-12

#align(
  left,
  text(14pt, rgb(21,76,140), weight:"bold")[
  Configuration File
])

== Ethernet
#table(
  columns: 3,
  [Field],[Type],[Description],
  [interface_name],[String],[Ethernet interface name],
  [prioritize_usr_space_eth_drv],[Boolean],[If true, prioritize obtaining slave configuration from ESI file; otherwise use slave EEPROM SSI data],
)
== EtherCAT
#table(
  columns: 4,
  [Field],[Type],[Description],[Unit],
  [esi_file_path],[String],[ESI file path],[],
  [prioritize_esi_config],[Boolean],[If true, prioritize obtaining slave configuration from ESI file; otherwise use slave EEPROM SSI data],[],
  [cycle_time],[32-bit unsigned integer],[EtherCAT cycle time, only multiples of 250us is supported],[us],
  [shift_time],[32-bit unsigned integer],[DC master frame send to sync0 offset],[% of cycle_time],
  [rx_frame_timeout],[32-bit unsigned integer],[Receive frame timeout, only supported on Linux and MacOS],[us],
)

#align(
  left,
  text(14pt, rgb(21,76,140), weight:"bold")[
  API's to be only called from within realtime cyclic thread
])
 Note: All the API's below are non blocking except for: 
#highlight[`thrd_rt_pre_opt_c()`], #highlight[`sleep_tx_frm_rd_cyc_fbk()`] and #highlight[`wr_cyc_cmd_prc_async_dc_sync_rx_frm()`]
 
 #table(
  columns: 5,

  table.header[API][Description][Parameters][Parameters Data Type][Returns],

  [`thrd_rt_pre_opt_c()`], [Thread real time optimization, to be called only once before the start of the real time thread], [], [],[],

  [`sleep_tx_frm_rd_cyc_` \ `fbk()`], [Sleep the required amount of time and transmit EtherCAT frame], [],[], [Boolean],
  
  [`wr_cyc_cmd_prc_async_` \ `dc_sync_rx_frm()`], [Process asynchronous EtherCAT commands such as coe, performce DC sync and receive ethercat frame], [], [], [],

  [`rd_slv_pos_act()`], [Read slave actual position], [`slv_idx`], [unsigned integer], [32-bit signed integer],

  table.cell(rowspan:2)[`wr_slv_trg_pos()`],table.cell(rowspan:2)[Write slave target position], [`slv_idx`],[unsigned integer], table.cell(rowspan:2)[],
  [`pos`], [32-bit integer],

  [`rd_slv_sta_wrd()`], [ Read slave status word for warning and alarm monitoring], [`slv_idx`], [unsigned integer], [16-bit unsigned integer],

  [`rd_slv_cnt_wrd()`], [ Read slave control word], [`slv_idx`], [unsigned integer], [16-bit unsigned integer],

  table.cell(rowspan:2)[`wr_slv_cnt_wrd()`],table.cell(rowspan:2)[Write slave control word i.e for clearning faults and alarms], [`slv_idx`],[unsigned integer], table.cell(rowspan:2)[],
  [`cnt_wrd`], [16-bit integer],

  [`rd_slv_servo_on_` \ `current()`], [Read current slave servo status (ON or OFF)], [`slv_idx`], [unsigned integer],[Boolean],
  
  table.cell(rowspan:2)[`wr_slv_servo_on_` \ `desired()`],table.cell(rowspan:2)[Write desired slave servo status (ON or OFF), note this causes changes to the control word], [`slv_idx`],[unsigned integer], table.cell(rowspan:2)[],
  [`servo_on_desired`], [Boolean], 
 )

#align(
  left,
  text(14pt, rgb(21,76,140), weight:"bold")[
  API's to be only called from within the main thread. 
])

Note: All the API's below are blocking except for #highlight[`get_number_of_slaves()`]

#table(
  columns: 5,
  //rows: 2em,
  [API],[Description],[Parameters],[Parameters Data Type],[Returns],

  table.cell(rowspan:2)[`get_ecat_master_ver()`],table.cell(rowspan:2)[Get EtherCAT master library version], [`ver`],[8-bit unsigned integer pointer], table.cell(rowspan:2)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`ver_len`], [Unsigned integer],

  [`sys_rt_pre_opt_c()`], [System real time optimization, to be called only once at the begining of main thread], [], [],[],

  [`init_network()`], [Scanes the network for slaves, and places them in preop ethercat state], [], [],[16-bit unsigned integer],

  [`get_number_of_slaves()`], [Gets number of slaves. Must be called after `init_network` api], [], [],[16-bit unsigned integer],

  [`req_preop()`], [Place all slaves in pre-operational EtherCAT state], [], [],[16-bit unsigned integer],
  
  [`req_op()`], [Place all slaves in operational EtherCAT state], [], [],[16-bit unsigned integer],


  table.cell(rowspan:4)[`coe_rd_u8()`], table.cell(rowspan:4)[coe u8 read operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[8-bit unsigned integer pointer],

  table.cell(rowspan:4)[`coe_wr_u8()`], table.cell(rowspan:4)[coe u8 write operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[8-bit unsigned integer],

  table.cell(rowspan:4)[`coe_rd_u16()`], table.cell(rowspan:4)[coe u16 read operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[16-bit unsigned integer pointer],

  table.cell(rowspan:4)[`coe_wr_u16()`], table.cell(rowspan:4)[coe u16 write operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[16-bit unsigned integer],

  table.cell(rowspan:4)[`coe_rd_u32()`], table.cell(rowspan:4)[coe u32 read operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[32-bit unsigned integer pointer],

  table.cell(rowspan:4)[`coe_wr_u32()`], table.cell(rowspan:4)[coe u32 write operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[32-bit unsigned integer],

  table.cell(rowspan:2)[`set_cia402_op_mode()`],table.cell(rowspan:2)[Set slave to cyclic position mode], [`slv_idx`],[unsigned integer], table.cell(rowspan:2)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`op_mode`], [8-bit unsigned integer],
)
//#pagebreak()
#align(
  left,
  text(14pt, rgb(21,76,140), weight:"bold")[
  Appendix A: ECAT result error codes
])
//== Appendix A: ECAT result error codes
#table(
  columns: 2,
  [Value],[Description],
  [0x0000],[Success],
  [0x0001],[Version string length insufficient],
  [0x0002],[Invalid slave index],
  [0x0003],[Uninitialized slave index],
  [0x0004],[Uninitialized station address],
  [0x0005],[Working counter not incremented],
  [0x0006],[Frame receive time out],
  [0x0007],[Frame command mismatch],
  [0x0008],[ESI file not found],
  [0x0009],[SM data cat section not found in SSI],
  [0x000A],[Register responce mismatch],
  [0x000B],[SSI maximum byte length reached],
  [0x000C],[Max retries reached, while polling CoE SM1 responce mbox ready status],
  [0x000D],[CoE mbox emergency],
  [0x000E],[CoE mbox abort code],
  [0x000F],[CiA operational mode maximum retries reached],
  [0x0010],[EtherCAT command mismatch],
  [0x0FFF],[Unspecified EtherCAT error],
)