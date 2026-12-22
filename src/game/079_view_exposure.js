// src/view/exposure.ts
const T19=__webgpu;
var Sun = class extends T19.DirectionalLight {
};
var Fill = class extends T19.HemisphereLight {
};
var Headlight = class extends T19.SpotLight {
};
var Fixture = class extends T19.PointLight {
};
var SunNode = class extends T19.DirectionalLightNode {
  updateType = T19.NodeUpdateType.RENDER;
};
var FillNode = class extends T19.HemisphereLightNode {
  updateType = T19.NodeUpdateType.RENDER;
};
var HeadlightNode = class extends T19.SpotLightNode {
  updateType = T19.NodeUpdateType.RENDER;
};
var FixtureNode = class extends T19.PointLightNode {
  updateType = T19.NodeUpdateType.RENDER;
};
function lightPerView(r) {
  r.library.addLight(SunNode, Sun);
  r.library.addLight(FillNode, Fill);
  r.library.addLight(HeadlightNode, Headlight);
  r.library.addLight(FixtureNode, Fixture);
}

