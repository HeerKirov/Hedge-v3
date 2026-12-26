<template>
    <div :class="$style.body">
        <slot/>
    </div>
</template>

<style module lang="sass">
.body
    position: relative
    width: 100%
    height: 100%
</style>
