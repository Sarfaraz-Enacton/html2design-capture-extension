  function hn(e, t, r, n, o, a) {
    var ye;
    let i = n == null ? void 0 : n.inverseTransform,
      s = [],
      l,
      c,
      u;
    if (!bn(e)) return null;
    let d = Pt(e);
    if (
      d === null ||
      d === "HEAD" ||
      d === "SCRIPT" ||
      d === "STYLE" ||
      d === "NOSCRIPT"
    )
      return null;
    let m = Ge(e);
    if (m && m.length > 0) {
      if (
        ((ye = m[0]) == null ? void 0 : ye.type) === "text" &&
        e.childNodes.length === 1
      ) {
        let z = st(e.childNodes[0], r, n);
        return ((z.sources = m), z);
      }
      u = Je(e);
    }
    let { styles: p, computedStyles: b } = ae(e);
    we(r, p);
    let F = ke(e, p, i != null),
      S = Ae(F, p),
      f = Ie(e, F, S, i),
      y = Pe(i, S, { x: f.x, y: f.y }),
      C = Ht(e, a);
    if (e instanceof SVGElement) l = Kt(e);
    else if (e instanceof HTMLCanvasElement) c = t.addCanvas(e);
    else if (
      e instanceof HTMLSlotElement &&
      e.getRootNode() instanceof ShadowRoot
    ) {
      let z = { inverseTransform: y, styles: p };
      s = it(e.assignedNodes({ flatten: !0 }), t, r, z, o, C);
    } else if (e.shadowRoot) {
      let z = { inverseTransform: y, styles: p };
      s = it(e.shadowRoot.childNodes, t, r, z, o, C);
    } else {
      let z = { inverseTransform: y, styles: p };
      s = it(e.childNodes, t, r, z, o, C);
    }
    let v;
    ((e instanceof HTMLInputElement && fn.has(e.type)) ||
      e instanceof HTMLTextAreaElement) &&
      e.placeholder &&
      (v = { placeholder: ae(e, "::placeholder").styles });
    let I,
      G = rt(e, "::before", Ne(e) + "::before", y, r),
      be = rt(e, "::after", Ne(e) + "::after", y, r);
    ((G || be) && (I = { before: G, after: be }), Et(e, p, t));
    let re = {
      nodeType: Node.ELEMENT_NODE,
      id: Ne(e),
      tag: d,
      attributes: yn(e),
      styles: p,
      rect: f,
      childNodes: s,
      content: l,
      placeholderUrl: c,
      pseudoElementNodes: I,
      pseudoElementStyles: v,
      owningReactComponent: C,
      sources: m,
      selectionSourceId: u,
    };
    return (
      Object.keys(b).length > 0 && (re.computedStyles = b),
      o == null ||
        o.collectElementSource(re.id, e, { componentName: !0, sourceFile: !0 }),
      re
    );
  }
