local function has_class(classes, wanted)
  for _, class in ipairs(classes) do
    if class == wanted then
      return true
    end
  end
  return false
end

local function image_for_mermaid(source)
  if source:match("stateDiagram%-v2") then
    return "assets/diagrams/command-lifecycle.svg", "Command lifecycle state diagram"
  end

  if source:match("sequenceDiagram") and source:match("Config Dialog") then
    return "assets/diagrams/configuration-lifecycle.svg", "Configuration lifecycle sequence diagram"
  end

  error("No SVG mapping exists for Mermaid diagram:\n" .. source)
end

function CodeBlock(element)
  if not has_class(element.classes, "mermaid") then
    return nil
  end

  local path, alt = image_for_mermaid(element.text)
  return pandoc.Para({ pandoc.Image({ pandoc.Str(alt) }, path) })
end
