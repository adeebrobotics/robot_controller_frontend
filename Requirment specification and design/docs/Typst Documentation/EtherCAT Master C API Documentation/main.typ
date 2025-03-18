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

Version: 0.1.12 \          
Last Updated: 2025-03-18

#align(
  left,
  text(14pt, rgb(21,76,140), weight:"bold")[
  API's to be only called from within realtime cyclic thread, all of which are non blocking with the exception 
  of `thrd_rt_pre_opt_c()`, `sleep_tx_frm_rd_cyc_fbk()` and `wr_cyc_cmd_prc_async_dc_sync_rx_frm()`
])

 #table(
  columns: 5,

  table.header[API][Description][Parameters][Parameters Data Type][Returns],

  [`thrd_rt_pre_opt_c()`], [Thread real time optimization, to be called only once before the start of the real time thread], [], [],[],

  [`sleep_tx_frm_rd_cyc_` \ `fbk()`], [Sleep the required amount of time and transmit EtherCAT frame], [],[], [Boolean],
  
  [`wr_cyc_cmd_prc_async_` \ `dc_sync_rx_frm()`], [Process asynchronous EtherCAT commands such as coe, performce DC sync and receive ethercat frame], [], [], [],

  [`rd_slv_pos_act()`], [Read slave actual position], [`slv_idx`], [unsigned integer], [32-bit integer],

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
  API's to be only called from within the main thread, note that they are all blocking with the exception of `get_number_of_slaves()`
])

#table(
  columns: 5,
  //rows: 2em,
  [API],[Description],[Parameters],[Parameters Data Type],[Returns],

  [`sys_rt_pre_opt_c()`], [System real time optimization, to be called only once at the begining of main thread], [], [],[],

  [`init_network()`], [Scanes the network for slaves, and places them in preop ethercat state], [], [],[16-bit unsigned integer],

  [`get_number_of_slaves()`], [Gets number of slaves. Must be called after `init_network` api], [], [],[16-bit unsigned integer],

  [`req_preop()`], [Used to go back to pre-operational state], [], [],[16-bit unsigned integer],
  
  [`req_op()`], [Place all slaves is operational EtherCAT state], [], [],[16-bit unsigned integer],


  table.cell(rowspan:4)[`coe_rd_u8()`], table.cell(rowspan:4)[coe u8 read operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[8-bit unsigned integer],

  table.cell(rowspan:4)[`coe_wr_u8()`], table.cell(rowspan:4)[coe u8 write operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[8-bit unsigned integer],

  table.cell(rowspan:4)[`coe_rd_u16()`], table.cell(rowspan:4)[coe u16 read operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[16-bit unsigned integer],

  table.cell(rowspan:4)[`coe_wr_u16()`], table.cell(rowspan:4)[coe u16 write operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[16-bit unsigned integer],

  table.cell(rowspan:4)[`coe_rd_u32()`], table.cell(rowspan:4)[coe u32 read operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[32-bit unsigned integer],

  table.cell(rowspan:4)[`coe_wr_u32()`], table.cell(rowspan:4)[coe u32 write operation], [`slv_idx`], [unsigned integer],table.cell(rowspan:4)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`index`], [16-bit unsigned integer],[`sub_index`],[8-bit unsigned integer],[`data`],[32-bit unsigned integer],

  table.cell(rowspan:2)[`set_cia402_op_mode()`],table.cell(rowspan:2)[Set slave to cyclic position mode], [`slv_idx`],[unsigned integer], table.cell(rowspan:2)[`rslt` \ *16-bit unsigned integer* \ #emph[See Appendix A: ECAT result error code.]],[`op_mode`], [8-bit unsigned integer],
)
#pagebreak()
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
  [0x0001],[Invalid slave index],
  [0x0002],[Uninitialized slave index],
  [0x0003],[Uninitialized station address],
  [0x0004],[Working counter not incremental],
  [0x0005],[Frame receive time out],
  [0x0006],[Frame command mismatch],
  [0x0007],[ESI file not found],
  [0x0008],[SM data cat section not found in SSI],
  [0x0009],[Register responce mismatch],
  [0x000A],[SSI maximum byte length reached],
  [0x000B],[Max retries reached, while polling coe sm1 responce mbox ready status],
  [0x000C],[CoE mbox emergency],
  [0x000D],[CoE mbox abort code],
  [0x000E],[Cia operational mode maximum retries reached],
  [0x000F],[Ecat command mismatch],
)