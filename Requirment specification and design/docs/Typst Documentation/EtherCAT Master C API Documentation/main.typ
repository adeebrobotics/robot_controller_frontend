#import "@preview/tablex:0.0.9": tablex, cellx, colspanx, rowspanx
#set page(
  paper: "us-letter",
  margin: (left: 10mm, right: 10mm, top: 10mm, bottom: 10mm),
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

// #show table.cell: it => {
//   if it.y == 0 {
//     set text(white)
//     strong(it)
//   } else if it.body == [] {
//     // Replace empty cells with 'N/A'
//     pad(it.inset)[_N/A_]
//   } else {
//     it
//   }
// }

#set table(

  fill: (_, y) =>
    if y == 0 {
      rgb(21,76,140)
    },
  align: (x, y) => if x == 0 or y == 0 { left } else { left },
)
Version: 1.0.0 \          
Last Updated: 2025-01-30

// == System Information

// #table(
//   columns: 4,
//   table.header[API Route][Description][Parameters][Returns],

//   [`/get_sw_release_version`], [GET], [Returns the current software release version], [],
// )

== Synchronous Commands

#{
  show table.cell.where(x: 0): cell => {
    show regex("\b.+?\b"): it => it.text.codepoints().join(sym.zws)
    cell
  }

 tablex(
  columns: 5,
  [API],[Description],[Parameters],[Parameters Data Type],[Returns Data Type],

  [`sleep_tx_frm_rd_cyc_fbk_c`], [Sleep the required amount of time and transmit EtherCAT frame], [],[], [Boolean],
  [wr_cyc_cmd_prc_async_dc_sync_rx_frm_c], [Process asynchronous EtherCAT commands such as coe, performce DC sync and receive ethercat frame], [], [], [],
  [`rd_slv_pos_act_c`], [Read slave actual position], [`slv_idx`], [*unsigned integer*], [32-bit integer],
  rowspanx(2)[`wr_slv_trg_pos_c`], rowspanx(2)[Write slave target position], [`slv_idx`],[*unsigned integer*], rowspanx(2)[],
  (), (), [`pos`],[*32-bit integer*], (),
  [`rd_slv_sta_wrd_c`], [ Read slave status word for warning and alarm monitoring], [`slv_idx`], [*unsigned integer*], [16-bit unsigned integer],
  rowspanx(2)[`wr_slv_cnt_wrd_c`], rowspanx(2)[Write slave control word for clearning faults and alarms], [`slv_idx`], [*unsigned integer*], rowspanx(2)[],
  (), (), [`cnt_wrd`],[*16-bit unsigned integer*], (), (),
)
}

== Asynchronous Commands
#table(
  columns: 4,
  rows: 2em,
  [API Route],[Description],[Parameters],[Returns],

  [`sys_rt_pre_opt_c`], [], [], [],
  [`thrd_rt_pre_opt_c`], [], [], [],
  [`rd_slv_servo_on_current`], [Read current slave servo status (ON or OFF)], [`slv_idx`(*unsigned integer*)], [Boolean],
  table.cell(rowspan: 2)[`wr_slv_servo_on_desired`], table.cell(rowspan: 2)[Write desired slave servo status (ON or OFF)], [`slv_idx` (*unsigned integer*)], table.cell(rowspan: 2)[],
  
  
  //[], [], [], [`slv_idx` (`servo_on_desired` (*Boolean*)],

//   [`init_network`], [This automatically places all slaves in preop ethercat state], [], [],
//   [`get_number_of_slaves`], [Gets number of slaves \ must be called after `init_network` api], [], [unsigned integer],
//   [`req_preop`], [Used to go back to pre-operational state], [], [],
//   [`req_op`], [Place all slaves is operational EtherCAT state], [], [],
//   [`coe_rd_u8`], [coe u8 read operation], [`slv_idx`(*unsigned integer*)\ `index`(*16-bit unsigned integer*)\ `sub_index`(*8-bit unsigned integer*)], [8-bit unsigned integer],
//   [`coe_wr_u8`], [coe u8 write operation], [`slv_idx`(*unsigned integer*)\ `index`(*16-bit unsigned integer*)\ `sub_index`(*8-bit unsigned integer*)\ `data`(*8-bit unsigned integer*)], [],
//   [`coe_rd_u16`], [coe u16 read operation], [`slv_idx`(*unsigned integer*)\ `index`(*16-bit unsigned integer*)\ `sub_index`(*8-bit unsigned integer*)], [16-bit unsigned integer],
//   [`coe_wr_u16`], [coe u16 write operation], [`slv_idx`(*unsigned integer*)\ `index`(*16-bit unsigned integer*)\ `sub_index`(*8-bit unsigned integer *)\ `data`(*16-bit unsigned integer*)], [],
//   [`coe_rd_u32`], [coe u32 read operation], [`slv_idx`(*unsigned integer*)\ `index`(*16-bit unsigned integer*)\ `sub_index`(*8-bit unsigned integer*)], [32-bit unsigned integer],
//   [`coe_wr_u32`], [coe u32 write operation], [`slv_idx`(*unsigned integer*),`index`(*16-bit unsigned integer*),`sub_index`(*8-bit unsigned integer*)\ `data`(*32-bit unsigned integer*)], [],
//   [`set_cia402_op_mode`], [Set slave to cyclic position mode], [`slv_idx`(*unsigned integer*)\ `op_mode`(*8-bit unsigned integer*)], [],
)