import MDEditor from '@uiw/react-md-editor'
import { markdownComponents } from './mindmap'

export default function Markdown({ source }: { source: string }) {
  return (
    <div data-color-mode="light" className="markdown">
      <MDEditor.Markdown source={source} components={markdownComponents} />
    </div>
  )
}
