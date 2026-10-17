// Shared deformation, applied to each chapter's OWN image coordinates.
// The center is invariant; no UV translation or extra nebula image is introduced.
export const backgroundBreathing = /* glsl */ `
  vec2 breathingUv(vec2 uv, vec2 center, float aspect, float time,
                   float period, float phase, float strength) {
    vec2 delta = uv - center;
    delta.x *= aspect;
    float radius = length(delta);
    float cycle = time * 6.28318530718 / period + phase;
    float envelope = 1.0 - smoothstep(0.12, 1.05, radius);
    float dilation = 1.0 - sin(cycle + radius * 5.0) * 0.018 * strength;
    float twist = sin(cycle * 0.83 + radius * 3.0) * 0.018 * envelope * strength;
    mat2 rotation = mat2(cos(twist), -sin(twist), sin(twist), cos(twist));
    delta = rotation * delta * dilation;
    delta.x /= aspect;
    return center + delta;
  }

  float breathingLight(float time, float period, float phase) {
    return 1.0 + 0.025 * sin(time * 6.28318530718 / period + phase);
  }
`;
