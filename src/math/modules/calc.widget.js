/*\
title: $:/plugins/nikorion/math/modules/calc.widget.js
type: application/javascript
module-type: widget
\*/

/*
 * calc.widget.js — <$calc> widget, drop-in replacement for tiddly-mathjs 🔁
 *
 * Wikis written for the tiddly-mathjs plugin of mklauber
 * ($:/plugins/mklauber/math.js) keep working when that plugin is replaced by
 * this one: their tiddlers need no change.  New content → use <$math>.
 *
 * Kept from the original widget:
 *   • the result is output as computed, with no formatting; no KaTeX;
 *   • the expression goes to math.js as written: no input normalisation, so
 *     none of the extra notations of <$math> (π, √, 1 000…);
 *   • errors read "Unable to parse '<expression>'", in English in every
 *     language: tiddlers may search for this text;
 *   • an empty expression gives "undefined";
 *   • `silence` hides errors as soon as it has a value, even "no".
 *
 * Functions renamed since the math.js 2 of the original keep their old name
 * (LEGACY_NAMES).  The settings of <$math> do not apply here.
 *
 * Both plugins define <$calc>.  When tiddly-mathjs is present and enabled,
 * this module exports nothing and leaves <$calc> to it; <$math> still works.
 * Disabling or removing tiddly-mathjs, then reloading, switches <$calc> here.
 */

(function () {
  "use strict";

  const Widget       = require("$:/core/modules/widgets/widget.js").widget;
  const mathInstance = require("$:/plugins/nikorion/math/modules/mathinstance.js");

  // The core registers the modules of enabled plugins only, and all of them
  // before it runs any widget module: the loading order does not matter.
  if ($tw.modules.titles["$:/plugins/mklauber/math.js/calc.js"]) return;

  // Name in math.js 2 → current name.
  const LEGACY_NAMES = { eval: "evaluate", eye: "identity", typeof: "typeOf", var: "variance" };

  // A new scope for each evaluation: an expression can assign variables.
  function legacyScope(math) {
    const scope = {};
    for (const [name, current] of Object.entries(LEGACY_NAMES)) scope[name] = math[current];
    return scope;
  }

  function CalcWidget(parseTreeNode, options) {
    this.initialise(parseTreeNode, options);
  }

  CalcWidget.prototype = new Widget();

  CalcWidget.prototype.render = function (parent, nextSibling) {
    this.parentDomNode = parent;
    this.computeAttributes();
    this.execute();

    // The body is rendered apart: only its text is used.
    const body = this.document.createElement("div");
    this.renderChildren(body);

    const node = this.document.createTextNode(this._evaluate(body.textContent));
    parent.insertBefore(node, nextSibling);
    this.domNodes.push(node);
  };

  CalcWidget.prototype.execute = function () {
    this.silence = this.getAttribute("silence");
    this.makeChildWidgets();
  };

  CalcWidget.prototype._evaluate = function (expression) {
    const math = mathInstance.getInstance("float");
    try {
      return String(math.evaluate(expression.trim(), legacyScope(math)));
    } catch (_) {
      return this.silence ? "" : "Unable to parse '" + expression + "'";
    }
  };

  CalcWidget.prototype.refresh = function (changedTiddlers) {
    const changed = this.computeAttributes();
    if (changed.silence || this.refreshChildren(changedTiddlers)) {
      this.refreshSelf();
      return true;
    }
    return false;
  };

  exports.calc = CalcWidget;

})();
