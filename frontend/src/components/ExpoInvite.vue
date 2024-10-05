<script setup>  
import Button from 'primevue/button';

const openRegistrationLink = () => {
  window.open('https://pei24.nvytes.co/pei24/register/68Q65.html', '_blank');
};
</script>
<template>
    <div class="subheader bg-yellow-200">
    <div
      class="mx-auto sm:px-7 px-4 max-w-screen-xl py-2 flex flex-row items-center justify-between">
      <img src="@/assets/packexpo_logo.png" alt="PACK Expo 2024 Logo" class="h-14 w-auto" />
      <span class="font-bold text-black text-center flex-grow mr-2 ml-2">
        Visit us at the, <a href="https://pei24.nvytes.co/pei24/register/68Q65.html" target="_blank" class="underline">PACK Expo 2024</a>
      </span>
      <Button label="Register for Free" class="p-button-raised p-button-text bg-white hover:bg-black hover:text-white" @click="openRegistrationLink" />
      
    </div>
  </div>
</template>