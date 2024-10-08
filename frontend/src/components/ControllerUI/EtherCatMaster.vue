<template>
    <div class="ethercat-manager">
      <h2>EtherCAT Manager</h2>
      <div class="ethernet-config">
        <h3>Ethernet Configuration</h3>
        <div>
          <label for="prioritize_usr_space_eth_drv">Prioritize User Space Ethernet Driver: </label>
          <input v-model="ethernet.prioritize_usr_space_eth_drv" type="checkbox" id="prioritize_usr_space_eth_drv" />
        </div>
      </div>
      <div class="ethercat-config">
        <h3>EtherCAT Configuration</h3>
        <div>
          <label for="esi_file_path">ESI File Path: </label>
          <input v-model="ethercat.esi_file_path" type="text" id="esi_file_path" />
        </div>
        <div>
          <label for="prioritize_esi_config">Prioritize ESI Config: </label>
          <input v-model="ethercat.prioritize_esi_config" type="checkbox" id="prioritize_esi_config" />
        </div>
        <div>
          <label for="cycle_time">Cycle Time (μs): </label>
          <input v-model.number="ethercat.cycle_time" type="number" id="cycle_time" step="250" />
        </div>
        <div>
          <label for="shift_time">Shift Time (%): </label>
          <input v-model.number="ethercat.shift_time" type="number" id="shift_time" min="0" max="100" />
        </div>
      </div>
    </div>
  </template>
  
  <script>
  export default {
    data() {
      return {
        ethernet: {
          prioritize_usr_space_eth_drv: true
        },
        ethercat: {
          esi_file_path: 'ESI/',
          prioritize_esi_config: true,
          cycle_time: 4000,
          shift_time: 30
        }
      };
    }
  };
  </script>
  
  <style scoped>
  .ethercat-manager {
    margin: 20px;
  }
  .ethernet-config, .ethercat-config {
    margin: 10px 0;
    padding: 10px;
    border: 1px solid #ccc;
  }
  .ethernet-config div, .ethercat-config div {
    margin-bottom: 10px;
  }
  </style>