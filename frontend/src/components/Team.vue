<template>
  <section class="p-4 py-20">
    <div class="w-full max-w-7xl mx-auto">
      <div class="pb-8 flex justify-between items-center gap-8">
        <h2 class="text-4xl lg:text-5xl pb-4">
          Our Team
        </h2>
        <!-- <div class="hidden md:flex gap-6 text-2xl"> -->
          <!-- <a href="">
            <i
              class="flex items-center justify-center text-black border border-black rounded-full p-2 bi bi-arrow-left"></i>
          </a>
          <a href="">
            <i
              class="flex items-center justify-center text-black border border-black rounded-full p-2 bi bi-arrow-right"></i>
          </a> -->
        <!-- </div> -->
      </div>

      <div class="flex gap-4">
        <MemberCard v-for="member in members" :key="member.id" :member="member" />
      </div>
    </div>
  </section>
</template>

<script setup>  
import MemberCard from './MemberCard.vue';
import photo_omar from '@/assets/image318.png';
import photo_fawaz from '@/assets/image518.png';
// import photo_ard from '@/assets/ard15.png';

const members = [
  {
    id: 1,
    name: 'Omar Abdul Hadi',
    details: 'Details about the member',
    // photo: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8ZmFzaGlvbnxlbnwwfHwwfHx8MA%3D%3D'
    photo: photo_omar,
    experience: [
      'PhD in Robotics, UC Berkeley',
      '10+ years in software engineering',
      'Ex-Yasakawa, Ex-AMAT, Ex-Apple employee',
      'Inventor of several trade secrets and patents'
    ],  
  },  
  {
    id: 2,
    name: 'Fawaz Abdul Hadi',
    details: 'Details about the member',
    experience: [
        'Mech. Engr, Cal State Northridge',
        '40+ years in manufacturing',
        'Ex-Rockwell employee',
        'Worked on space shuttle and main engine'
    ],
    photo: photo_fawaz
    // photo: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8ZmFzaGlvbnxlbnwwfHwwfHx8MA%3D%3D'
  }
]
</script>

<style scoped>

</style>
