import { useState } from 'react'
import {
  ArrowRight,
  Check,
  CircleAlert,
  Database,
  Eye,
  FileCheck2,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react'
import { AccordionItem } from '../components/AccordionItem'
import { usePageTitle } from '../lib/usePageTitle'

export default function DataPage() {
  usePageTitle('数据说明')
  const [activeLayer, setActiveLayer] = useState<'collect' | 'explain' | 'act'>('collect')
  const layerContent = {
    collect: {
      title: '采集：只取完成目的所需的数据',
      text: '只用到宿舍用电、时间和数据是否完整。寝室用代号，不和姓名绑在一起。',
      items: ['15 分钟级宿舍分户用能', '7号楼北楼 1—6 层与匿名宿舍代号', '数据质量与 23:00 断电校历标签'],
    },
    explain: {
      title: '解释：先看质量，再形成提示',
      text: '缺失、跳变和低置信度数据会被明确标记；算法输出保留依据，不把可能性描述成事实。',
      items: ['完整度与异常跳变检查', '同星期、同时段历史参考', '可解释线索与置信度'],
    },
    act: {
      title: '行动：建议与管理结论分开',
      text: '学生侧建议不用于处分或个体排名；管理侧高风险事件必须经过人工复核，保留状态变化记录。',
      items: ['低打扰行动建议', '人工复核与状态记录', '聚合活动效果观察'],
    },
  } as const
  const currentLayer = layerContent[activeLayer]

  return (
    <div className="data-page page">
      <section className="data-hero">
        <div className="shell data-hero__inner">
          <div>
            <p className="eyebrow eyebrow--light">
              <span>数据说明与隐私设计</span>
              <i />
            </p>
            <h1>
              看得见数据，
              <br />
              也看得见边界。
            </h1>
          </div>
          <div className="data-hero__copy">
            <p>
              这栋楼 36 间六人间，15 分钟读一次表。晚上 23:00 断电，没有空调，也没有电热水器。
            </p>
          </div>
        </div>
      </section>

      <section className="data-journey shell">
        <div className="section-heading">
          <div>
            <h2>从读数到提醒，中间不跳过解释。</h2>
          </div>
          <p>点击三个环节，查看每一步建议处理什么、明确不做什么。</p>
        </div>
        <div className="journey-layout">
          <div className="journey-tabs" role="tablist" aria-label="数据旅程环节">
            {[
              { id: 'collect', number: '01', label: '采集与整理', icon: <Database /> },
              { id: 'explain', number: '02', label: '质量与解释', icon: <Eye /> },
              { id: 'act', number: '03', label: '建议与复核', icon: <FileCheck2 /> },
            ].map((layer) => (
              <button
                key={layer.id}
                type="button"
                role="tab"
                aria-selected={activeLayer === layer.id}
                className={activeLayer === layer.id ? 'is-active' : ''}
                onClick={() => setActiveLayer(layer.id as typeof activeLayer)}
              >
                <span>{layer.icon}</span>
                <small>{layer.number}</small>
                <strong>{layer.label}</strong>
                <ArrowRight size={16} />
              </button>
            ))}
          </div>
          <div className="journey-detail" role="tabpanel">
            <span className="journey-detail__icon">
              {activeLayer === 'collect' ? (
                <Database />
              ) : activeLayer === 'explain' ? (
                <Eye />
              ) : (
                <FileCheck2 />
              )}
            </span>
            <h3>{currentLayer.title}</h3>
            <p>{currentLayer.text}</p>
            <ul>
              {currentLayer.items.map((item) => (
                <li key={item}>
                  <Check size={14} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="privacy-principles">
        <div className="shell">
          <div className="section-heading">
            <div>
              <span className="section-index">怎么保护</span>
              <h2>默认克制，而不是事后补救。</h2>
            </div>
          </div>
          <div className="privacy-grid">
            {[
              {
                icon: <LockKeyhole />,
                title: '最小必要',
                text: '只建议采集实现能源反馈所必需的字段，不读取聊天内容、应用浏览记录或精确定位。',
              },
              {
                icon: <ShieldCheck />,
                title: '分级可见',
                text: '学生查看自己的聚合反馈；管理端默认展示空间级结果，不提供个体能耗排行。',
              },
              {
                icon: <Eye />,
                title: '解释可查',
                text: '异常提示显示依据、置信度与数据质量，使用者可以识别哪些只是可能性。',
              },
              {
                icon: <FileCheck2 />,
                title: '人工负责',
                text: '系统只提供线索。涉及现场处置或管理判断时，由获得授权的人员复核。',
              },
            ].map((item, index) => (
              <article key={item.title}>
                <span className="privacy-index">0{index + 1}</span>
                <i>{item.icon}</i>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="data-details shell">
        <div className="section-heading">
          <div>
            <h2>这里会用到哪些数。</h2>
          </div>
        </div>
        <div className="accordion-list">
          <AccordionItem title="会用到哪些数据？" eyebrow="范围" defaultOpen>
            <div className="field-grid">
              <div>
                <strong>用电读数</strong>
                <p>电量、功率、时间和寝室代号。</p>
              </div>
              <div>
                <strong>用来解释的上下文</strong>
                <p>是否工作日、数据是否完整、这间寝室自己的近期习惯。</p>
              </div>
              <div>
                <strong>你做过的事</strong>
                <p>任务有没有勾、积分、活动有没有参加。</p>
              </div>
            </div>
          </AccordionItem>
          <AccordionItem title="“异常”是怎么来的？" eyebrow="判断">
            <p>
              先跟这间寝室自己最近同样的日子、同样的时段比。持续偏高或读数跳了，才标出来请你看一眼。
              不表示一定浪费，更不会点名是谁干的。
            </p>
          </AccordionItem>
          <AccordionItem title="活动前后变化能证明节电吗？" eyebrow="活动">
            <p>
              不能单独证明。天气、作息、谁在寝室都会影响用电。前后对比只说明这段时间数怎么变。
            </p>
          </AccordionItem>
          <AccordionItem title="数据会留多久？" eyebrow="保存">
            <p>
              任务勾选和已读状态只存在这台设备。用电读数按寝室代号汇总，不存姓名和证件号。
            </p>
          </AccordionItem>
        </div>
      </section>

      <section className="limitations-section">
        <div className="shell limitations-layout">
          <div>
            <h2>有几件事不会做。</h2>
          </div>
          <ul>
            <li>
              <CircleAlert size={17} />
              <span>不看聊天、定位，也不认具体是哪个人。</span>
            </li>
            <li>
              <CircleAlert size={17} />
              <span>不做全楼用电排名。</span>
            </li>
            <li>
              <CircleAlert size={17} />
              <span>不拿用电曲线判断谁在不在寝室。</span>
            </li>
            <li>
              <CircleAlert size={17} />
              <span>不替代空开，也不下处分结论。</span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  )
}
