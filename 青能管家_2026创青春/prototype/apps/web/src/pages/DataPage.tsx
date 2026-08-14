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
  usePageTitle('数据与隐私')
  const [activeLayer, setActiveLayer] = useState<'collect' | 'explain' | 'act'>('collect')
  const layerContent = {
    collect: {
      title: '采集：只取完成目的所需的数据',
      text: '原型假设以宿舍聚合能耗、时间戳和数据质量状态为主。身份数据采用化名标识，并与原始能耗分开存放。',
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
              演示样本：7号学生宿舍楼北楼 36 间六人间、216 人、2026-03-09 至 03-29、15 分钟粒度。
              23:00 断电，无空调、无电采暖、无宿舍电热水器。这是产品设计说明，不是已部署系统。
            </p>
            <span className="prototype-badge prototype-badge--light">
              <Database size={13} />
              原型场景化仿真
            </span>
          </div>
        </div>
      </section>

      <section className="data-journey shell">
        <div className="section-heading">
          <div>
            <span className="section-index">01 / 数据旅程</span>
            <h2>从读数到行动，中间不省略解释。</h2>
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
              <span className="section-index">02 / 隐私原则</span>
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
            <span className="section-index">03 / 字段与口径</span>
            <h2>展开查看原型中的数据约定。</h2>
          </div>
        </div>
        <div className="accordion-list">
          <AccordionItem title="原型会展示哪些数据？" eyebrow="DATA SCOPE" defaultOpen>
            <div className="field-grid">
              <div>
                <strong>能耗读数</strong>
                <p>仿真电量、功率、时间戳、空间与回路标签。</p>
              </div>
              <div>
                <strong>解释上下文</strong>
                <p>仿真宿舍类型、校历标签、数据完整度与历史基线版本。</p>
              </div>
              <div>
                <strong>行动记录</strong>
                <p>任务完成状态、积分与活动参与的仿真记录。</p>
              </div>
            </div>
          </AccordionItem>
          <AccordionItem title="“异常”是如何产生的？" eyebrow="EXPLANATION">
            <p>
              原型先比较同空间、同周期与相似条件下的参考区间，再标记持续偏离或读数跳变。
              异常只表示“值得检查”，不能直接推断浪费、故障或某个人的行为。
            </p>
          </AccordionItem>
          <AccordionItem title="活动效果可以证明节能吗？" eyebrow="EFFECT">
            <p>
              不能。前后差异可能同时受天气、作息、参与人群与设备变化影响。
              原型只展示校正后的相关变化，并明确标注“仿真”；真实评估仍需严谨的对照设计。
            </p>
          </AccordionItem>
          <AccordionItem title="数据应该保存多久？" eyebrow="RETENTION">
            <p>
              原型不实际存储个人数据。若未来进入真实设计，应按用途设置最短保存期，
              到期删除或进一步聚合，并向使用者说明查询、更正和退出机制。
            </p>
          </AccordionItem>
        </div>
      </section>

      <section className="limitations-section">
        <div className="shell limitations-layout">
          <div>
            <span className="section-index">04 / 当前限制</span>
            <h2>这是可交互的产品假设，不是已投入运行的系统。</h2>
          </div>
          <ul>
            <li>
              <CircleAlert size={17} />
              <span>未连接任何真实表计、校园系统或学生账户。</span>
            </li>
            <li>
              <CircleAlert size={17} />
              <span>所有数值、异常、积分与活动效果均由同一套场景化仿真生成。</span>
            </li>
            <li>
              <CircleAlert size={17} />
              <span>未开展真实试点，不能据此声明节能量或行为改变。</span>
            </li>
            <li>
              <CircleAlert size={17} />
              <span>隐私设计仍需在真实落地前完成法律、伦理与安全评估。</span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  )
}
