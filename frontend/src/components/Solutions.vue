<template>
  <section class="p-4 py-20">
    <div class="w-full max-w-7xl mx-auto">
      <div class="flex flex-col lg:flex-row gap-4">
        <div
          class="bg-img-ard15 flex w-full rounded-xl p-8 min-h-[400px] md:min-h-[600px] lg:min-h-[800px] bg-cover bg-center border">
          <div class="mt-auto flex flex-col md:flex-row gap-4 w-full">
            <a href=""
              class="bg-white hover:bg-black hover:text-white p-2 text-xl rounded-full w-full flex gap-4 justify-between items-center">
              <span class="pl-2">Learn more</span>
              <i
                class="flex items-center justify-center bi bi-arrow-down bg-black text-white rounded-full p-1 w-[40px] h-[40px] text-center"></i>
            </a>
            <a href=""
              class="bg-white hover:bg-black hover:text-white p-2 text-xl rounded-full w-full flex gap-4 justify-between items-center">
              <span class="pl-2">Contact us</span>
              <i
                class="flex items-center justify-center bi bi-envelope bg-black text-white rounded-full p-1 w-[40px] h-[40px] text-center"></i>
            </a>
          </div>
        </div>
        <div class="w-full flex flex-col gap-4">
          <div class="w-full h-full rounded-xl p-8 bg-gradient-to-tr from-gray-200 to-gray-100  shadow-xl">
            <h1 class="text-2xl lg:text-4xl mb-auto pb-10">
              Industrial Solutions at your fingertips
            </h1>
            <p>
              Lorem, ipsum dolor sit amet consectetur adipisicing elit. Itaque, neque iusto. Aperiam animi, facere
              numquam corrupti fugit non laboriosam excepturi quaerat a mollitia ut.
            </p>
          </div>
          <div class="h-full flex flex-col md:flex-row gap-4">
            <a href=""
              class="bg-img-comp min-h-[150px] flex w-full overflow-hidden rounded-xl bg-gray-300 bg-cover bg-center border">
              <p class="text-white text-lg font-bold mt-auto w-full p-2 bg-black bg-opacity-70">
                Robot Controller
              </p>
            </a>
            <a href=""
              class="min-h-[150px] flex w-full overflow-hidden rounded-xl bg-gray-300 bg-cover bg-center border">
              <p class="text-white text-lg font-bold mt-auto w-full p-2 bg-black bg-opacity-70">
                Other Solutions
              </p>
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.bg-img-ard15 {
  background-image: url('@/assets/ard15.png');
  background-size: contain;
  background-repeat: no-repeat;
  /* background-position: center; */
}

.bg-img-comp {
  background-image: url('@/assets/robo_control.png');
  background-size: contain;
  background-repeat: no-repeat;
  /* background-position: center; */
}
</style>
