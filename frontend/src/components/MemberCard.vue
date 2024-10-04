<template>
    <a href="" class="w-full flex flex-col gap-2">
        <div class="max-h-[300px] md:max-h-[500px] overflow-hidden rounded-xl shadow-xl relative">
        <i
            class="flex items-center justify-center text-white rounded-full bg-black p-2 bi bi-arrow-up-right absolute top-4 right-4"></i>
        <div class="bg-gray-200">
            <img class="w-full"
                :src="member.photo"
                alt="member photo">
        </div>
        </div>
        <h3 class="text-2xl pt-4">{{member.name}}</h3>
        <p>
        {{member.details}}
        </p>
    </a>
</template>

<script setup>

defineProps({
    member: {
        type: Object,
        required: true,
        default: () => ({
            id: 1,
            name: 'Omar Abdul Hadi',
            details: 'Details about the member',
            photo: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8ZmFzaGlvbnxlbnwwfHwwfHx8MA%3D%3D'
        })
    }
});
</script>