<script setup lang="ts">
import { ElementPopupMenu } from "@/components/interaction"
import { Icon, Button } from "@/components/universal"
import { useDetailPaneTabResolve, useFindSimilarDetailPanel } from "@/services/main/find-similar"
import { MenuItem } from "@/modules/popup-menu"
import { numbers } from "@/utils/primitives"

const { operators: { allBooks, addToBook, addToCollection, markIgnored, cloneImage, deleteItem } } = useFindSimilarDetailPanel()

const { existedRelations } = useDetailPaneTabResolve()

const addToBookMenuItems = () => <MenuItem<undefined>[]>allBooks.value.map(b => ({type: "normal", label: b.title, click: () => addToBook(b.id)}))

</script>

<template>
    <div :class="$style.pane">
        <section :class="$style.card">
            <h3 :class="$style.label"><Icon icon="wine-bottle"/>项目处理</h3>
            <template v-for="r in existedRelations">
                <p v-if="r.type === 'SOURCE_IDENTITY_EQUAL'" :class="[$style.relation, 'has-text-warning']"><Icon icon="equals" :class="$style['relation-icon']"/>
                    <template v-if="r.sourcePartName !== null"><b>相同的来源页名</b>: {{ r.site }}/{{ r.sourcePartName }}</template>
                    <template v-else-if="r.sourcePart !== null"><b>相同的来源ID与页码</b>: {{ r.site }} {{ r.sourceId }} p{{ r.sourcePart }}</template>
                    <template v-else><b>相同的来源ID</b>: {{ r.site }} {{ r.sourceId }}</template>
                </p>
                <p v-else-if="r.type === 'SOURCE_IDENTITY_SIMILAR'" :class="[$style.relation, 'has-text-info']"><Icon icon="equals"/><b>相同的来源ID，不同的页码</b>: {{ r.site }} {{ r.sourceId }}</p>
                <p v-else-if="r.type === 'HIGH_SIMILARITY'" :class="[$style.relation, 'has-text-success']"><Icon icon="face-smile-beam"/><b>内容相似</b>: {{ numbers.round2decimal(r.similarity * 100) }}%</p>
                <p v-else-if="r.type === 'SOURCE_RELATED'" :class="[$style.relation, 'has-text-info']"><Icon icon="hand-scissors"/><b>相关关系</b>: 来源关联项</p>
                <p v-else-if="r.type === 'SOURCE_BOOK'" :class="[$style.relation, 'has-text-info']"><Icon icon="marker"/><b>相关关系</b>: 来源集合 {{ r.site }}-{{ r.sourceBookCode }}</p>
                <p v-else-if="r.type === 'ASSOCIATED'" :class="[$style.relation, 'has-text-secondary']"><Icon icon="check"/><b>已关联</b>: 关联组引起的关联</p>
                <p v-else-if="r.type === 'COLLECTION'" :class="[$style.relation, 'has-text-secondary']"><Icon icon="check"/><b>已关联</b>: 同一个集合 {{ r.collectionId }}</p>
                <p v-else-if="r.type === 'BOOK'" :class="[$style.relation, 'has-text-secondary']"><Icon icon="check"/><b>已关联</b>: 同一个画集 {{ r.bookId }}</p>
                <p v-else-if="r.type === 'IGNORED'" :class="[$style.relation, 'has-text-secondary']"><Icon icon="check"/><b>已标记忽略</b></p>
            </template>
            <Button :class="$style.action" size="small" icon="images" @click="addToCollection()">加入集合</Button>
            <ElementPopupMenu :items="addToBookMenuItems" position="bottom" v-slot="{ popup, setEl, attrs }">
                <Button :ref="setEl" v-bind="attrs" :class="$style.action" size="small" icon="clone" end-icon="ellipsis-v" :disabled="allBooks.length <= 0" @click="popup">加入画集</Button>
            </ElementPopupMenu>
            <Button :class="$style.action" size="small" icon="copy" @click="cloneImage()">图像替换</Button>
            <Button :class="$style.action" size="small" icon="link-slash" @click="markIgnored()">添加忽略标记</Button>
            <Button :class="$style.action" size="small" icon="trash" @click="deleteItem()">删除项目</Button>
        </section>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.pane
    display: flex
    flex-direction: column
    gap: size.$spacing-3
    padding: 0 0 size.$spacing-4

.card
    display: flex
    flex-direction: column
    gap: size.$spacing-1
    min-width: 0
    padding: size.$spacing-3
    background-color: var(--color-block)
    border-radius: size.$radius-size-very-large

.label
    display: flex
    align-items: center
    justify-content: center
    gap: 0.4em
    margin: 0 0 size.$spacing-2
    font-size: size.$font-size-std
    font-weight: 650

.relation
    margin: 0 0 size.$spacing-1
    font-size: size.$font-size-small
    line-height: 1.45

.relation-icon
    margin-left: 0.75em
    transform: translateX(-4px)

.action
    width: 100%
    justify-content: flex-start
    text-align: left
</style>
