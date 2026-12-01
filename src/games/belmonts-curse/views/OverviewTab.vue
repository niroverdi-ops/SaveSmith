<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@host/i18n'
import { setPlayTimeSeconds } from '../model/saveModel'
import { useBcEditor } from './inject'

const editor = useBcEditor()

const version = computed(() => {
  void editor.rev
  return editor.save.player.version
})
const saveDate = computed(() => {
  void editor.rev
  return editor.save.player.saveDate
})
const playTimeInSeconds = computed(() => {
  void editor.rev
  const v = Number(editor.save.player.playTimeInSeconds)
  return Number.isFinite(v) && v >= 0 ? v : 0
})

/** Split stored float seconds into h / m / s (fractional part stays on seconds). */
const parts = computed(() => {
  const total = playTimeInSeconds.value
  const h = Math.floor(total / 3600)
  const m = Math.floor((total - h * 3600) / 60)
  const s = Math.round((total - h * 3600 - m * 60) * 1000) / 1000
  return { h, m, s }
})

const formatted = computed(() => {
  const { h, m, s } = parts.value
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')
  return `${h}:${pad(m)}:${pad(s)}`
})

function write(seconds: number): void {
  if (!Number.isFinite(seconds) || seconds < 0) return
  editor.markDirty(() => setPlayTimeSeconds(editor.save, seconds))
}

function changePart(which: 'h' | 'm' | 's', v: number | null | undefined): void {
  if (v === null || v === undefined || Number.isNaN(v)) return
  const next = { ...parts.value, [which]: v }
  write(next.h * 3600 + next.m * 60 + next.s)
}

function changeRaw(v: number | null | undefined): void {
  if (v === null || v === undefined || Number.isNaN(v)) return
  write(v)
}
</script>

<template>
  <div class="bc-overview" :data-ss-rev="editor.rev">
    <el-descriptions :column="1" border>
      <el-descriptions-item :label="t('bc.overview.version')">{{ version }}</el-descriptions-item>
      <el-descriptions-item :label="t('bc.overview.saveDate')">{{ saveDate }}</el-descriptions-item>
      <el-descriptions-item :label="t('bc.overview.playTime')">
        {{ playTimeInSeconds }} ({{ formatted }})
      </el-descriptions-item>
    </el-descriptions>

    <el-alert
      type="info"
      show-icon
      :closable="false"
      :title="t('bc.overview.playTimeHint')"
      class="hint"
    />
    <el-form label-width="160px">
      <el-form-item :label="t('bc.overview.playTimeEdit')">
        <div class="hms">
          <el-input-number
            :model-value="parts.h"
            :min="0"
            :step="1"
            :precision="0"
            controls-position="right"
            data-testid="bc-playtime-h"
            @update:model-value="(v) => changePart('h', v)"
          />
          <span>{{ t('bc.overview.hours') }}</span>
          <el-input-number
            :model-value="parts.m"
            :min="0"
            :max="59"
            :step="1"
            :precision="0"
            controls-position="right"
            data-testid="bc-playtime-m"
            @update:model-value="(v) => changePart('m', v)"
          />
          <span>{{ t('bc.overview.minutes') }}</span>
          <el-input-number
            :model-value="parts.s"
            :min="0"
            :max="59.999"
            :step="1"
            controls-position="right"
            data-testid="bc-playtime-s"
            @update:model-value="(v) => changePart('s', v)"
          />
          <span>{{ t('bc.overview.seconds') }}</span>
        </div>
      </el-form-item>
      <el-form-item :label="t('bc.overview.playTimeRaw')">
        <el-input-number
          :model-value="playTimeInSeconds"
          :min="0"
          :step="60"
          data-testid="bc-playtime-raw"
          @update:model-value="changeRaw"
        />
      </el-form-item>
    </el-form>
  </div>
</template>

<style scoped>
.bc-overview {
  max-width: 640px;
}
.hint {
  margin: 16px 0;
}
.hms {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.hms :deep(.el-input-number) {
  width: 110px;
}
</style>
