  function ae(e, t) {
    var i, s, l;
    let r = {},
      n = window.getComputedStyle(e, t);
    for (let [c, u] of Jr) {
      let d = n[c];
      d !== u && (r[c] = d);
    }
    let o = {},
      a = "computedStyleMap" in e && !t ? e.computedStyleMap() : null;
    if (a) {
      for (let c of ["width", "height"]) {
        let u =
          (i = a == null ? void 0 : a.get(ve[c])) == null
            ? void 0
            : i.toString();
        u && u === Ee[c] && delete r[c];
      }
      for (let c of Gr) {
        let u = (s = a.get(ve[c])) == null ? void 0 : s.toString();
        u && u !== Ee[c] && u !== r[c] && (o[c] = u);
      }
      for (let c of Zr)
        ((l = a.get(ve[c])) == null ? void 0 : l.toString()) === "auto" &&
          (r[c] = "auto");
    }
    for (let c of qr)
      r[c.width] == null && (delete r[c.style], delete r[c.color]);
    return (
      r.outlineWidth == null && (delete r.outlineStyle, delete r.outlineColor),
      { styles: r, computedStyles: o }
    );
  }
  var Zr = ["marginTop", "marginRight", "marginBottom", "marginLeft"],
    qr = [
      {
        style: "borderTopStyle",
        width: "borderTopWidth",
        color: "borderTopColor",
      },
      {
        style: "borderRightStyle",
        width: "borderRightWidth",
        color: "borderRightColor",
      },
      {
        style: "borderBottomStyle",
        width: "borderBottomWidth",
        color: "borderBottomColor",
      },
      {
        style: "borderLeftStyle",
        width: "borderLeftWidth",
        color: "borderLeftColor",
      },
    ],
    Gr = [
      "gridTemplateColumns",
      "gridTemplateRows",
      "gridColumnStart",
      "gridColumnEnd",
      "gridRowStart",
      "gridRowEnd",
      "columnGap",
      "rowGap",
      "gridAutoFlow",
      "gridTemplateAreas",
      "gridAutoColumns",
      "gridAutoRows",
    ],
    Ee = {
      alignContent: "normal",
      alignItems: "normal",
      alignSelf: "auto",
      aspectRatio: "auto",
      backdropFilter: "none",
      backgroundAttachment: "scroll",
      backgroundBlendMode: "normal",
      backgroundClip: "border-box",
      backgroundColor: "rgba(0, 0, 0, 0)",
      backgroundImage: "none",
      backgroundOrigin: "padding-box",
      backgroundPositionX: "0%",
      backgroundPositionY: "0%",
      backgroundRepeat: "repeat",
      backgroundSize: "auto",
      borderBottomColor: "rgb(0, 0, 0)",
      borderBottomLeftRadius: "0px",
      borderBottomRightRadius: "0px",
      borderBottomStyle: "none",
      borderBottomWidth: "0px",
      borderCollapse: "separate",
      borderImageOutset: "0",
      borderImageRepeat: "stretch",
      borderImageSlice: "100%",
      borderImageSource: "none",
      borderImageWidth: "1",
      borderLeftColor: "rgb(0, 0, 0)",
      borderLeftStyle: "none",
      borderLeftWidth: "0px",
      borderRightColor: "rgb(0, 0, 0)",
      borderRightStyle: "none",
      borderRightWidth: "0px",
      borderSpacing: "0px",
      borderTopColor: "rgb(0, 0, 0)",
      borderTopLeftRadius: "0px",
      borderTopRightRadius: "0px",
      borderTopStyle: "none",
      borderTopWidth: "0px",
      bottom: "auto",
      boxShadow: "none",
      boxSizing: "content-box",
      clear: "none",
      clip: "auto",
      clipPath: "none",
      clipRule: "nonzero",
      color: "rgb(0, 0, 0)",
      colorScheme: "normal",
      columnCount: "auto",
      columnFill: "balance",
      columnGap: "normal",
      columnRuleColor: "rgb(0, 0, 0)",
      columnRuleStyle: "none",
      columnRuleWidth: "0px",
      columnSpan: "none",
      columnWidth: "auto",
      contain: "none",
      containerType: "normal",
      content: "normal",
      contentVisibility: "visible",
      display: "",
      filter: "none",
      flexBasis: "auto",
      flexDirection: "row",
      flexGrow: "0",
      flexShrink: "1",
      flexWrap: "nowrap",
      float: "none",
      fontFamily: "Times",
      fontFeatureSettings: "normal",
      fontKerning: "auto",
      fontOpticalSizing: "auto",
      fontPalette: "normal",
      fontSize: "16px",
      fontSizeAdjust: "none",
      fontStretch: "100%",
      fontStyle: "normal",
      fontWeight: "400",
      gridAutoColumns: "auto",
      gridAutoFlow: "row",
      gridAutoRows: "auto",
      gridColumnEnd: "auto",
      gridColumnStart: "auto",
      gridRowEnd: "auto",
      gridRowStart: "auto",
      gridTemplateAreas: "none",
      gridTemplateColumns: "none",
      gridTemplateRows: "none",
      height: "auto",
      isolation: "auto",
      justifyItems: "normal",
      justifySelf: "auto",
      justifyContent: "normal",
      left: "auto",
      letterSpacing: "normal",
      lineBreak: "auto",
      lineHeight: "normal",
      listStyleImage: "none",
      listStylePosition: "outside",
      listStyleType: "disc",
      marginBottom: "0px",
      marginLeft: "0px",
      marginRight: "0px",
      marginTop: "0px",
      maxHeight: "none",
      maxWidth: "none",
      minHeight: "0px",
      minWidth: "0px",
      mixBlendMode: "normal",
      objectFit: "fill",
      opacity: "1",
      order: "0",
      outlineColor: "rgb(0, 0, 0)",
      outlineOffset: "0px",
      outlineStyle: "none",
      outlineWidth: "0px",
      overflow: "visible",
      overflowX: "visible",
      overflowY: "visible",
      position: "static",
      paddingBottom: "0px",
      paddingLeft: "0px",
      paddingRight: "0px",
      paddingTop: "0px",
      quotes: "auto",
      right: "auto",
      rowGap: "normal",
      strokeDasharray: "none",
      strokeDashoffset: "0px",
      strokeLinecap: "butt",
      strokeLinejoin: "miter",
      strokeMiterlimit: "4",
      strokeOpacity: "1",
      strokeWidth: "1px",
      textAlign: "start",
      textDecorationColor: "rgb(0, 0, 0)",
      textDecorationLine: "none",
      textDecorationStyle: "solid",
      textIndent: "0px",
      textShadow: "none",
      textTransform: "none",
      textWrapStyle: "auto",
      top: "auto",
      perspective: "none",
      transform: "none",
      transformOrigin: "auto",
      translate: "none",
      transitionProperty: "all",
      verticalAlign: "baseline",
      visibility: "visible",
      whiteSpace: "normal",
      width: "auto",
      willChange: "auto",
      writingMode: "horizontal-tb",
      zIndex: "auto",
      rotate: "none",
      scale: "none",
    };
  var Jr = Object.freeze(Object.entries(Ee)),
    ve = {};
  for (let e of Object.keys(Ee)) {
    let t = e.replace(/([A-Z])/g, "-$1").toLowerCase();
    ve[e] = t;
  }
  var Nt = (e) =>
    Boolean(
      (e.rotate && e.rotate !== "none") ||
      (e.scale && e.scale !== "none") ||
      (e.transform && e.transform !== "none") ||
      (e.translate && e.translate !== "none"),
    );
  function ke(e, t, r) {
    if (e instanceof HTMLElement && (Nt(t) || r))
      return { width: e.offsetWidth, height: e.offsetHeight };
    if (e instanceof HTMLElement) {
      let n = e.getBoundingClientRect();
      return { width: n.width, height: n.height };
    } else if (e instanceof SVGSVGElement) {
      let n = getComputedStyle(e);
      return {
        width: parseFloat(n.width) || e.width.baseVal.value,
        height: parseFloat(n.height) || e.height.baseVal.value,
      };
    } else if (e instanceof SVGGraphicsElement) {
      let n = e.getBBox();
      return { width: n.width, height: n.height };
    } else if (e instanceof MathMLElement) {
      let n = e.getBoundingClientRect();
      return { width: n.width, height: n.height };
    } else {
      if (e instanceof Text)
        throw new Error(
          "Text nodes should be handled separately with their range contexts, not as regular elements with dimensions",
        );
      return { width: 0, height: 0 };
    }
  }
  function Rt(e, t) {
    return e.endsWith("%") ? `${(parseFloat(e) / 100) * t}px` : e;
  }
  function Qr(e, t) {
    var i, s, l;
    if (!t) return new DOMMatrix();
    let r = t.trim().split(/\s+/);
    if (r.length === 0) return new DOMMatrix();
    if (r.length > 3) throw new Error(`Invalid translate value: ${t}`);
    let n = Rt((i = r[0]) != null ? i : "0px", e.width),
      o = Rt((s = r[1]) != null ? s : "0px", e.height),
      a = (l = r[2]) != null ? l : "0px";
    return new DOMMatrix(`translate3d(${n}, ${o}, ${a})`);
  }
  function en(e) {
    var r, n;
    if (!e) return new DOMMatrix();
    let t = e.trim().split(/\s+/);
    if (t.length === 0) return new DOMMatrix();
    if (t.length > 3) throw new Error(`Invalid scale value: ${e}`);
    return new DOMMatrix(
      `scale3d(${t[0]}, ${(r = t[1]) != null ? r : t[0]}, ${(n = t[2]) != null ? n : 1})`,
    );
  }
  function tn(e) {
    if (!e) return new DOMMatrix();
    let t = e.trim().split(/\s+/);
    if (t.length === 0) return new DOMMatrix();
    if (t.length === 1) return new DOMMatrix(`rotate(${t[0]})`);
    if (t.length === 2)
      switch (t[0]) {
        case "x":
          return new DOMMatrix(`rotateX(${t[1]})`);
        case "y":
          return new DOMMatrix(`rotateY(${t[1]})`);
        case "z":
          return new DOMMatrix(`rotateZ(${t[1]})`);
        default:
          return new DOMMatrix();
      }
    return t.length === 4
      ? new DOMMatrix(`rotate3d(${t[0]}, ${t[1]}, ${t[2]}, ${t[3]})`)
      : new DOMMatrix();
  }
