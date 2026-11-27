import { Component } from 'react'

/** 前端错误边界：单页渲染异常时给出可读提示，避免整树白屏。 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(err) {
    return { error: err }
  }

  componentDidCatch(err) {
    console.error('页面渲染异常：', err)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="card">
          <h2>页面出了点小状况</h2>
          <p className="muted">{this.state.error.message || '内容暂时无法显示。'}</p>
          <button className="primary" onClick={() => this.setState({ error: null })}>
            返回重试
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
