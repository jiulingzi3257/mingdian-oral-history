import { useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { api } from '../api'
import { EVIDENCE_LABEL, EVIDENCE_TAG_CLASS, STAGE_LABEL } from '../constants'

echarts.use([BarChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])

const EVIDENCE_ORDER = ['single', 'repeated', 'verified', 'uncertain', 'refused']

export default function TimelinePage({ personId }) {
  const [timeline, setTimeline] = useState([])
  const [events, setEvents] = useState([])
  const chartRef = useRef(null)

  useEffect(() => {
    api.timeline(personId).then(setTimeline).catch(() => {})
    api.events(personId).then(setEvents).catch(() => {})
  }, [personId])

  const stageStats = useMemo(() => {
    const stages = Object.keys(STAGE_LABEL)
    return stages.map((stage) => {
      const inStage = events.filter((e) => (e.stage || 'unsorted') === stage)
      const counts = Object.fromEntries(EVIDENCE_ORDER.map((k) => [k, 0]))
      inStage.forEach((e) => { counts[e.evidence] = (counts[e.evidence] || 0) + 1 })
      return { stage: STAGE_LABEL[stage], ...counts }
    })
  }, [events])

  useEffect(() => {
    if (!chartRef.current || stageStats.length === 0) return
    const chart = echarts.init(chartRef.current)
    chart.setOption({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { textStyle: { fontSize: 12 } },
      grid: { left: 40, right: 16, top: 30, bottom: 30 },
      xAxis: { type: 'category', data: stageStats.map((s) => s.stage) },
      yAxis: { type: 'value', minInterval: 1 },
      series: EVIDENCE_ORDER.map((k) => ({
        name: EVIDENCE_LABEL[k],
        type: 'bar',
        stack: 'total',
        data: stageStats.map((s) => s[k])
      }))
    })
    const onResize = () => chart.resize()
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener('resize', onResize); chart.dispose() }
  }, [stageStats])

  return (
    <div>
      <h1>人生时间轴</h1>
      <p className="muted">三层时序：人生阶段 → 年代段 → 事件卡；颜色对应证据等级。</p>

      <div className="card">
        <div ref={chartRef} style={{ width: '100%', height: 280 }} />
      </div>

      {timeline.length === 0 && <div className="card muted">还没有记录，先去访谈页聊几段往事。</div>}

      {timeline.map((stage) => (
        <div className="card" key={stage.stage}>
          <h2 style={{ marginTop: 0 }}>{STAGE_LABEL[stage.stage] || stage.stage}</h2>
          {stage.decades.map((d) => (
            <div key={d.decade} style={{ margin: '10px 0' }}>
              <div className="muted">{d.decade}</div>
              {d.events.map((e) => (
                <div key={e.id} style={{ padding: '8px 0', borderBottom: '1px dashed var(--line)' }}>
                  <span className={`tag ${EVIDENCE_TAG_CLASS[e.evidence]}`}>{EVIDENCE_LABEL[e.evidence]}</span>
                  <span className="muted">提及 {e.mentionCount} 次</span>
                  <div>{e.description}</div>
                  {e.rawQuote && e.rawQuote !== e.description && (
                    <div className="muted">原话摘录：{e.rawQuote}</div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
