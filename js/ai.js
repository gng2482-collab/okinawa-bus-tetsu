// 沖縄バス鉄 - 移動経路探索＆COM社長AI思考エンジン
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};

(function (ns) {
  /**
   * 現在の移動履歴（path）から次に進める隣接ノード一覧を返す。
   * 基本ルール：同じターン中に一度通ったマスには戻れない。
   * 例外（詰み防止）：全ての隣接マスが訪問済み（古宇利島・伊計島など行き止まり）なら、
   * 折り返しを許可する。
   */
  ns.getNextStepCandidates = function (path) {
    var currId = path[path.length - 1];
    var node = ns.NODE_MAP[currId];
    if (!node) return [];

    var visited = {};
    for (var i = 0; i < path.length; i++) {
      visited[path[i]] = true;
    }

    var unvisited = [];
    var open = ns.openEdges(currId);
    for (var j = 0; j < open.length; j++) {
      var nb = open[j];
      if (!visited[nb]) {
        unvisited.push(nb);
      }
    }

    if (unvisited.length > 0) {
      return unvisited;
    }

    // 行き止まりで全隣接が訪問済みの場合：直前のマス以外があればそちら、なければ直前マスへ折り返し
    if (open.length <= 1) {
      return open.slice();
    }
    var prevId = path.length >= 2 ? path[path.length - 2] : null;
    var fallback = open.filter(function (id) { return id !== prevId; });
    return fallback.length > 0 ? fallback : open.slice();
  };

  /**
   * 現在の path と残り歩数 remainingSteps から、ちょうど0歩で到達できる
   * すべての終点ノードIDと、そこへの有効なパス（残りの移動列）を探索して返す。
   * 戻り値: { [targetNodeId]: [step1, step2, ... targetNodeId] }
   */
  ns.findReachableTargets = function (currentPath, remainingSteps, destinationId) {
    var results = {};
    if (remainingSteps <= 0) return results;

    // 探索数が膨張しないよう上限ガード付きDFS（沖縄マップは分岐が適度なので極めて高速）
    var explored = 0;
    var MAX_EXPLORE = 12000;

    function dfs(path, stepsLeft, allowRevisit) {
      if (explored > MAX_EXPLORE) return;
      explored++;

      if (stepsLeft === 0) {
        var endId = path[path.length - 1];
        var suffix = path.slice(currentPath.length);
        if (!results[endId]) {
          results[endId] = suffix;
        }
        return;
      }

      var currId = path[path.length - 1];
      var node = ns.NODE_MAP[currId];
      if (!node) return;

      var open = ns.openEdges(currId);
      var nexts;
      var nextAllowRevisit = allowRevisit;

      if (!allowRevisit) {
        var visited = {};
        for (var i = 0; i < path.length; i++) visited[path[i]] = true;
        nexts = [];
        for (var j = 0; j < open.length; j++) {
          if (!visited[open[j]]) nexts.push(open[j]);
        }
        if (nexts.length === 0) {
          // 行き止まり折り返し
          nextAllowRevisit = true;
          nexts = open.slice();
        }
      } else {
        // 折り返し後は直前マスへの連続Uターンだけ避ける
        var prevId = path.length >= 2 ? path[path.length - 2] : null;
        nexts = open.filter(function (id) { return id !== prevId; });
        if (nexts.length === 0) nexts = open.slice();
      }

      // 目的地に近い方向を優先して探索（良い経路を先に見つけるため）
      if (destinationId) {
        nexts.sort(function (a, b) {
          return ns.getDistance(a, destinationId) - ns.getDistance(b, destinationId);
        });
      }

      for (var k = 0; k < nexts.length; k++) {
        path.push(nexts[k]);
        dfs(path, stepsLeft - 1, nextAllowRevisit);
        path.pop();
      }
    }

    dfs(currentPath.slice(), remainingSteps, false);
    return results;
  };

  // ==================== COM 社長 AI ====================
  ns.AI = {
    /**
     * ターン開始時にカードを使うか判断する
     * 戻り値: null（サイコロを振る） または { cardIndex, cardId, targetPlayerId?, chosenSteps?, duplicateIndex? }
     */
    decideCardAction: function (state, player) {
      if (!player.cards || player.cards.length === 0 || player.trip) return null;

      var diff = state.difficulty || 'normal';
      var useChance = diff === 'hard' ? 0.95 : (diff === 'normal' ? 0.78 : 0.45);
      if (Math.random() > useChance) return null;

      var destId = state.destinationId;
      var dist = ns.getDistance(player.nodeId, destId);
      var hasBinbou = state.binbougami && state.binbougami.holderId === player.id;

      // 1. 自分に貧乏神がいて「シーサーのお守り」があれば即使用！
      if (hasBinbou) {
        var charmIdx = player.cards.indexOf('shisa_charm');
        if (charmIdx !== -1) {
          return {
            cardIndex: charmIdx,
            cardId: 'shisa_charm',
            targetPlayerId: this._pickBestRival(state, player)
          };
        }
      }

      // 2. 目的地まで1〜6マスなら指定歩数カードでピタリゴール！
      if (dist >= 1 && dist <= 3) {
        var yuiIdx = player.cards.indexOf('yuirail_13');
        if (yuiIdx !== -1) {
          return { cardIndex: yuiIdx, cardId: 'yuirail_13', chosenSteps: dist };
        }
      }
      if (dist >= 1 && dist <= 6) {
        var freeIdx = player.cards.indexOf('freepass');
        if (freeIdx !== -1) {
          return { cardIndex: freeIdx, cardId: 'freepass', chosenSteps: dist };
        }
      }

      // 3. 目的地がかなり遠い（13マス以上）なら「空港シャトルカード」
      if (dist >= 13) {
        var shuttleIdx = player.cards.indexOf('airport_shuttle');
        if (shuttleIdx !== -1) {
          return { cardIndex: shuttleIdx, cardId: 'airport_shuttle' };
        }
      }

      // 3.5 航空券・フェリー周遊券で大きく近づけるなら使う
      var wi = ['sky_ticket', 'ferry_pass'];
      for (var w = 0; w < wi.length; w++) {
        var wIdx = player.cards.indexOf(wi[w]);
        if (wIdx === -1) continue;
        var spot = ns.nearestHub(destId, ns.CARDS[wi[w]].place);
        if (ns.getDistance(spot, destId) <= dist - 8) return { cardIndex: wIdx, cardId: wi[w], targetNodeId: spot };
      }
      var tyIdx = player.cards.indexOf('typhoon_call');
      if (tyIdx !== -1 && !state.typhoon) {
        var rv = this._pickClosestRivalToDest(state, player);
        var reg = rv && ns.NODE_MAP[rv.nodeId].region;
        if (reg && ns.TYPHOON_REGIONS.indexOf(reg) > 0 && reg !== ns.NODE_MAP[player.nodeId].region) return { cardIndex: tyIdx, cardId: 'typhoon_call', region: reg };
      }

      // 4. 目的地が遠い（6マス以上）なら複数サイコロカード
      if (dist >= 6) {
        var movePriority = ['yanbaru_exp', 'bus111', 'tokkyu', 'kyuko'];
        for (var m = 0; m < movePriority.length; m++) {
          var mIdx = player.cards.indexOf(movePriority[m]);
          if (mIdx !== -1) {
            return { cardIndex: mIdx, cardId: movePriority[m] };
          }
        }
      }

      // 5. 目的地がとても遠い（20マス以上）なら「ぶっ飛びバスカード」
      if (dist >= 20) {
        var btIdx = player.cards.indexOf('buttobi');
        if (btIdx !== -1) {
          return { cardIndex: btIdx, cardId: 'buttobi' };
        }
      }

      // 6. 現金が少ない・または利益が大きいときに「臨時ボーナス」「ゆいまーる」
      var bonusIdx = player.cards.indexOf('bonus_money');
      if (bonusIdx !== -1) {
        return { cardIndex: bonusIdx, cardId: 'bonus_money' };
      }
      var osuIdx = player.cards.indexOf('osusowake');
      if (osuIdx !== -1) {
        var richest = this._getRichestRival(state, player);
        if (richest && richest.money >= 8000) {
          return { cardIndex: osuIdx, cardId: 'osusowake' };
        }
      }

      // 7. 物件半額バフカード（現金に余裕があれば）
      var discIdx = player.cards.indexOf('uchina_discount');
      if (discIdx !== -1 && !player.discountActive && player.money >= 3000) {
        return { cardIndex: discIdx, cardId: 'uchina_discount' };
      }

      // 8. ライバルが目的地に近いなら「国道58号渋滞カード」
      var jamIdx = player.cards.indexOf('route58_jam');
      if (jamIdx !== -1) {
        var dangerRival = this._pickClosestRivalToDest(state, player);
        if (dangerRival && ns.getDistance(dangerRival.nodeId, destId) <= 6) {
          return { cardIndex: jamIdx, cardId: 'route58_jam', targetPlayerId: dangerRival.id };
        }
      }

      // 9. カード奪取
      var stealIdx = player.cards.indexOf('card_steal');
      if (stealIdx !== -1 && player.cards.length < 8) {
        var cardRich = this._pickCardRichRival(state, player);
        if (cardRich) {
          return { cardIndex: stealIdx, cardId: 'card_steal', targetPlayerId: cardRich.id };
        }
      }

      // 10. ダビングカード（レアカードがあるなら複製）
      var dubIdx = player.cards.indexOf('dubbing');
      if (dubIdx !== -1 && player.cards.length < 8) {
        var bestCopyIdx = -1;
        var bestRarity = 0;
        for (var c = 0; c < player.cards.length; c++) {
          if (c === dubIdx) continue;
          var def = ns.CARDS[player.cards[c]];
          if (def && def.rarity > bestRarity) {
            bestRarity = def.rarity;
            bestCopyIdx = c;
          }
        }
        if (bestCopyIdx !== -1 && bestRarity >= 2) {
          return { cardIndex: dubIdx, cardId: 'dubbing', duplicateIndex: bestCopyIdx };
        }
      }

      // 11. 残り距離が4〜5でも急行があれば使うことがある
      if (dist >= 4) {
        var kIdx = player.cards.indexOf('kyuko');
        if (kIdx !== -1 && Math.random() < 0.5) {
          return { cardIndex: kIdx, cardId: 'kyuko' };
        }
      }

      return null;
    },

    /**
     * 到達可能な終点と経路マップからCOMにとって最良の移動経路を選ぶ
     */
    chooseBestPath: function (state, player, reachableMap) {
      var targetIds = Object.keys(reachableMap);
      if (targetIds.length === 0) return [];

      var destId = player.trip || state.destinationId;   // 旅に出ているときは、その街へ向かう
      var hasBinbou = state.binbougami && state.binbougami.holderId === player.id;
      var binbouHolder = state.binbougami && state.binbougami.holderId !== null
        ? state.players[state.binbougami.holderId]
        : null;
      var diff = state.difficulty || 'normal';
      var noiseScale = diff === 'easy' ? 280 : (diff === 'normal' ? 75 : 15);

      var bestPath = reachableMap[targetIds[0]];
      var bestScore = -999999;

      for (var i = 0; i < targetIds.length; i++) {
        var tid = targetIds[i];
        var path = reachableMap[tid];
        var node = ns.NODE_MAP[tid];
        var score = 0;

        // 1. 目的地ピタリ到着は絶対最優先！
        if (tid === destId) {
          score += 50000;
        }

        // 2. 目的地にどれだけ近づくか
        var dEnd = ns.getDistance(tid, destId);
        score -= dEnd * 140;

        // 3. 貧乏神のなすりつけ / 回避
        if (hasBinbou) {
          for (var p = 0; p < state.players.length; p++) {
            var rival = state.players[p];
            if (rival.id === player.id) continue;
            if (path.indexOf(rival.nodeId) !== -1) {
              score += 2800; // すれ違いまたは同マスでなすりつけ！
              break;
            }
          }
        } else if (binbouHolder && binbouHolder.id !== player.id) {
          if (tid === binbouHolder.nodeId) {
            score -= 2200; // 貧乏神持ちと同じマスには止まらない
          }
        }

        // 4. マスの種類による評価
        if (node.type === 'station') {
          var buyableCount = 0;
          var canMonopoly = false;
          var unowned = 0;
          var myOwned = 0;
          var disc = player.discountActive ? 0.5 : 1;
          for (var pr = 0; pr < node.properties.length; pr++) {
            var prop = node.properties[pr];
            var owner = state.ownership[prop.id];
            if (owner === undefined || owner === null) {
              unowned++;
              if (player.money >= Math.floor(prop.price * disc)) {
                buyableCount++;
              }
            } else if (owner === player.id) {
              myOwned++;
            }
          }
          if (unowned > 0 && myOwned + buyableCount === node.properties.length) {
            canMonopoly = true;
          }
          score += buyableCount > 0 ? 220 : 40;
          if (canMonopoly) score += 350;
          // 地域の「進出」まであと1駅なら、寄り道する価値がある
          if (myOwned === 0 && buyableCount > 0 && diff !== 'easy') {
            var ar = ns.areaState(state, ns.AREA_OF[tid], player.id);
            if (ar.have > 0) score += ar.have === ar.n - 1 ? 620 : 120;
          }
          if (player.discountActive && buyableCount > 0) score += 450;
          var pj = ns.projectAt(tid);
          if (pj && state.ownership[pj.id] === undefined && player.money >= pj.price * 1.15 && diff !== 'easy') score += 1200;
        } else if (node.type === 'plus' || node.eff === 'plus') {
          score += 180;
        } else if (node.type === 'nice') {
          score += player.cards.length < 8 ? 360 : 40;
        } else if (node.type === 'card' || node.eff === 'card') {
          score += player.cards.length < 8 ? 200 : 20;
        } else if (node.type === 'shop') {
          score += (player.money >= 5000 && player.cards.length < 6) ? 160 : 10;
        } else if (node.type === 'minus' || node.eff === 'minus') {
          score -= 260;
        } else if (node.type === 'event') {
          score += 210;
        } else if (node.type === 'sea' || node.type === 'sky') {
          score += 120;
        }
        if (ns.PEACE[tid] && !(player.peace && player.peace[tid])) score += 500;   // 記憶のスタンプ
        if (state.treasure && path.indexOf(state.treasure.id) !== -1) score += 1500;
        else if (state.treasure) score -= ns.getDistance(tid, state.treasure.id) <= 6 ? ns.getDistance(tid, state.treasure.id) * 60 - 360 : 0;
        // 飛行機代と高速料金を気にする
        if (ns.game) score -= Math.min(700, ns.game._tollDue(player, [player.nodeId].concat(path)) * 0.12);
        if (player.money < 1500) score -= ns.pathFare([player.nodeId].concat(path)) * 0.3;

        // 性格補正
        var ch = ns.CHARACTERS[player.id];
        if (ch.personality === 'investor' && node.type === 'station') score += 90;
        if (ch.personality === 'careful' && node.type === 'minus') score -= 140;
        if (ch.personality === 'aggressive' && tid === destId) score += 1000;

        // 難易度に応じた揺らぎ
        score += (Math.random() - 0.5) * noiseScale;

        if (score > bestScore) {
          bestScore = score;
          bestPath = path;
        }
      }

      return bestPath;
    },

    /**
     * 物件駅に止まったときにCOMが買う物件IDのリストを決める
     */
    choosePropertiesToBuy: function (state, player, stationNode) {
      if (!stationNode || !stationNode.properties) return [];
      var disc = player.discountActive ? 0.5 : 1;
      var reserve = state.month === 3 ? 0 : (player.money > 15000 ? 1500 : 500);
      var budget = player.money - reserve;
      if (budget <= 0) return [];

      // 未購入物件を収益率順（独占可能なら優先）に並べる
      var unowned = stationNode.properties.filter(function (p) {
        return state.ownership[p.id] === undefined || state.ownership[p.id] === null;
      }).slice();

      unowned.sort(function (a, b) {
        return b.rate - a.rate || a.price - b.price;
      });

      // 強さで買い物の思い切りが変わる：よわい=1件まで、ふつう=1〜2件、つよい=買えるだけ
      var limit = { easy: 1, normal: Math.random() < 0.4 ? 1 : 2 }[state.difficulty] || 99;
      var bought = [];
      for (var i = 0; i < unowned.length && bought.length < limit; i++) {
        var cost = Math.floor(unowned[i].price * disc);
        if (cost <= budget) {
          bought.push(unowned[i].id);
          budget -= cost;
        }
      }
      return bought;
    },

    /**
     * カード売り場でCOMが買うカードIDを決める（最大1枚）
     */
    chooseCardToBuy: function (state, player, shopNodeId) {
      if (player.cards.length >= 8) return null;
      var inv = ns.SHOP_INVENTORY[shopNodeId] || ['kyuko', 'tokkyu'];
      var bestId = null;
      var bestVal = 0;
      for (var i = 0; i < inv.length; i++) {
        var c = ns.CARDS[inv[i]];
        if (!c) continue;
        if (player.money >= c.price + 2000) {
          var val = c.rarity * 10 + (c.type === 'move' || c.type === 'choose_move' ? 15 : 5);
          if (val > bestVal) {
            bestVal = val;
            bestId = c.id;
          }
        }
      }
      return bestId;
    },

    _pickBestRival: function (state, player) {
      var best = null;
      var bestAsset = -Infinity;
      for (var i = 0; i < state.players.length; i++) {
        var p = state.players[i];
        if (p.id === player.id) continue;
        var a = ns.calcTotalAssets(state, p);
        if (a > bestAsset) {
          bestAsset = a;
          best = p;
        }
      }
      return best ? best.id : (player.id + 1) % state.players.length;
    },

    _getRichestRival: function (state, player) {
      var best = null;
      for (var i = 0; i < state.players.length; i++) {
        var p = state.players[i];
        if (p.id === player.id) continue;
        if (!best || p.money > best.money) best = p;
      }
      return best;
    },

    _pickClosestRivalToDest: function (state, player) {
      var best = null;
      var bestD = 999;
      for (var i = 0; i < state.players.length; i++) {
        var p = state.players[i];
        if (p.id === player.id || p.skipTurns > 0) continue;
        var d = ns.getDistance(p.nodeId, state.destinationId);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    },

    _pickCardRichRival: function (state, player) {
      var best = null;
      for (var i = 0; i < state.players.length; i++) {
        var p = state.players[i];
        if (p.id === player.id || p.cards.length === 0) continue;
        if (!best || p.cards.length > best.cards.length) best = p;
      }
      return best;
    }
  };

  // 増資（★）を含めた物件の価値。★1つごとに元値の60%ぶん上がる
  ns.propValue = function (state, prop) {
    return Math.round(prop.price * (1 + 0.6 * ((state.levels && state.levels[prop.id]) || 0)));
  };
  // 道のりに含まれる飛行機代の合計（空の道1マスごと）
  ns.pathFare = function (ids) {
    var f = 0;
    for (var i = 1; i < ids.length; i++) {
      var e = ns.EDGE[ids[i - 1] + '__' + ids[i]] || ns.EDGE[ids[i] + '__' + ids[i - 1]];
      if (e) f += e.fare;
    }
    return f;
  };
  // 目的地にいちばん近い空港（air）または港（port）。kind なしは両方
  ns.nearestHub = function (destId, kind) {
    var best = null, bd = 999;
    ns.NODES.forEach(function (n) {
      if (kind === 'air' ? !n.isAirport : kind === 'port' ? !n.isPort : !(n.isPort || n.isAirport)) return;
      var d = ns.getDistance(n.id, destId);
      if (d < bd) { bd = d; best = n.id; }
    });
    return best;
  };

  // 総資産計算ヘルパー（現金＋所有物件評価額）
  ns.calcPropertyValue = function (state, playerId) {
    var total = 0;
    Object.keys(state.ownership).forEach(function (propId) {
      if (state.ownership[propId] === playerId) {
        var prop = ns.PROPERTY_MAP[propId];
        if (prop) total += ns.propValue(state, prop);
      }
    });
    return total;
  };

  ns.calcTotalAssets = function (state, player) {
    return player.money + ns.calcPropertyValue(state, player.id);
  };

  // 駅独占チェック
  ns.isStationMonopolizedBy = function (state, stationId, playerId) {
    var st = ns.NODE_MAP[stationId];
    if (!st || !st.properties || st.properties.length === 0) return false;
    for (var i = 0; i < st.properties.length; i++) {
      if (state.ownership[st.properties[i].id] !== playerId) return false;
    }
    return true;
  };

  // 決算収益計算（独占駅は収益2倍！）
  ns.calcAnnualIncome = function (state, playerId) {
    var total = 0;
    var details = [];
    ns.STATIONS.forEach(function (st) {
      var isMono = ns.isStationMonopolizedBy(state, st.id, playerId);
      var stIncome = 0;
      var mul = ns.areaMul(state, st.id, playerId);
      var count = 0;
      st.properties.forEach(function (prop) {
        if (state.ownership[prop.id] === playerId) {
          var base = Math.round(ns.propValue(state, prop) * (prop.rate / 100));
          stIncome += Math.round((isMono ? base * 2 : base) * mul);
          count++;
        }
      });
      if (count > 0) {
        total += stIncome;
        details.push({ stationName: st.shortName, income: stIncome, isMono: isMono, count: count });
      }
    });
    // 夢の大事業
    (ns.PROJECTS || []).forEach(function (j) {
      if (state.ownership[j.id] !== playerId) return;
      var v = Math.round(j.price * j.rate / 100);
      total += v;
      details.push({ stationName: j.name, income: v, isMono: false, count: 1 });
    });
    return { total: total, details: details };
  };

  // 金額フォーマット（万円単位 → 「1億2,500万円」「-3,000万円」等）
  ns.formatMoney = function (manYen) {
    var sign = manYen < 0 ? '-' : '';
    var abs = Math.abs(Math.round(manYen));
    if (abs === 0) return '0万円';
    var oku = Math.floor(abs / 10000);
    var man = abs % 10000;
    if (oku > 0 && man > 0) {
      return sign + oku.toLocaleString('ja-JP') + '億' + man.toLocaleString('ja-JP') + '万円';
    } else if (oku > 0) {
      return sign + oku.toLocaleString('ja-JP') + '億円';
    }
    return sign + man.toLocaleString('ja-JP') + '万円';
  };
})(window.OkinawaBusTetsu);
