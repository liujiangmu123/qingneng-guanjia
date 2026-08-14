import { Link } from 'react-router-dom'
import { BrandMark } from './BrandMark'

export function AppFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="footer-brand">
          <BrandMark />
          <div>
            <strong>青能管家</strong>
            <span>让数据帮助理解，让行动保持温度。</span>
          </div>
        </div>
        <div className="footer-links" aria-label="页脚导航">
          <Link to="/student">学生端</Link>
          <Link to="/school">管理端</Link>
          <Link to="/report">周期报告</Link>
          <Link to="/data">数据说明</Link>
          <Link to="/settings">设置</Link>
        </div>
        <p className="footer-note">
          原型场景化仿真：按春季宿舍作息与设备边界生成，用于验证产品流程，不代表真实接入、试点或节能业绩。
        </p>
      </div>
    </footer>
  )
}
